import { env } from '../config/env.js';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { ensureDemoMatch, recordBall, getMatchStats } from './matchService.js';
import { scoreOverPredictions, getLeaderboard } from './predictionService.js';
import { generateBallCommentary, generateInningsSummary } from './aiService.js';
import { broadcastToMatch } from '../ws/wsHub.js';

const BATTERS = ['Rohit Sharma', 'Virat Kohli', 'Suryakumar Yadav', 'Hardik Pandya', 'Rishabh Pant', 'Ravindra Jadeja'];
const BOWLERS = ['Pat Cummins', 'Mitchell Starc', 'Josh Hazlewood', 'Adam Zampa', 'Glenn Maxwell'];

let timer = null;
let overRunsAccumulator = 0;

function pickRandomDelivery(match) {
  const outcomes = [
    { runs: 0, extras: 0, extraType: 'none', isWicket: false },
    { runs: 1, extras: 0, extraType: 'none', isWicket: false },
    { runs: 2, extras: 0, extraType: 'none', isWicket: false },
    { runs: 4, extras: 0, extraType: 'none', isWicket: false },
    { runs: 6, extras: 0, extraType: 'none', isWicket: false },
    { runs: 0, extras: 1, extraType: 'wide', isWicket: false },
    { runs: 0, extras: 0, extraType: 'none', isWicket: true, wicketType: 'caught' },
  ];
  const weights = [0.28, 0.30, 0.12, 0.14, 0.06, 0.05, 0.05];
  const r = Math.random();
  let acc = 0;
  let chosen = outcomes[0];
  for (let i = 0; i < outcomes.length; i++) {
    acc += weights[i];
    if (r <= acc) {
      chosen = outcomes[i];
      break;
    }
  }

  const batterIdx = match.wickets % BATTERS.length;
  const bowlerIdx = Math.floor(match.legalBalls / 6) % BOWLERS.length;

  return {
    ...chosen,
    batsman: BATTERS[batterIdx],
    nonStriker: BATTERS[(batterIdx + 1) % BATTERS.length],
    bowler: BOWLERS[bowlerIdx],
  };
}

export async function emitNextBall(matchId = 'demo', customDelivery = null) {
  let match = await Match.findOne({ matchId });
  if (!match && matchId === 'demo') {
    match = await ensureDemoMatch();
  }
  if (!match) return null;

  // Reset demo match if 20 overs (120 legal balls) or 10 wickets reached
  if (matchId === 'demo' && (match.legalBalls >= 120 || match.wickets >= 10)) {
    const stats = await getMatchStats('demo');
    const highlights = await generateInningsSummary(stats);
    broadcastToMatch('demo', { type: 'innings_summary', innings: match.currentInnings, highlights });

    await Ball.deleteMany({ matchId: 'demo' });
    match.runs = 0;
    match.wickets = 0;
    match.legalBalls = 0;
    match.lastSeq = 0;
    match.currentInnings = 1;
    await match.save();
    overRunsAccumulator = 0;
  }

  const delivery = customDelivery || pickRandomDelivery(match);
  const { match: updatedMatch, ball } = await recordBall(matchId, delivery);

  // 1. Broadcast ball immediately (<1s)
  broadcastToMatch(matchId, {
    type: 'ball',
    seq: ball.seq,
    ball: ball.toObject(),
  });

  // 2. Non-blocking AI commentary
  generateBallCommentary(ball)
    .then(async (commentary) => {
      await Ball.updateOne({ _id: ball._id }, { $set: { commentary } });
      broadcastToMatch(matchId, {
        type: 'commentary',
        seq: ball.seq,
        commentary,
      });
    })
    .catch(() => {});

  // 3. Track over runs & score predictions when over completes
  overRunsAccumulator += ball.runs + ball.extras;
  if (ball.isLegal && updatedMatch.legalBalls % 6 === 0) {
    const completedOver = updatedMatch.legalBalls / 6;
    await scoreOverPredictions(matchId, updatedMatch.currentInnings, completedOver, overRunsAccumulator);
    overRunsAccumulator = 0;
    const leaderboard = await getLeaderboard(matchId);
    broadcastToMatch(matchId, { type: 'leaderboard', leaderboard });
  }

  return ball;
}

export function startDemoSimulator() {
  if (timer) return;
  ensureDemoMatch()
    .then(() => {
      timer = setInterval(() => {
        emitNextBall('demo').catch((err) => console.error('[Simulator Error]', err));
      }, env.simulatorIntervalMs);
      console.log(`[Simulator] Running for 'demo' every ${env.simulatorIntervalMs}ms`);
    })
    .catch((err) => console.error('[Simulator Init Error]', err));
}

export function stopDemoSimulator() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
