import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';

export function formatOvers(legalBalls) {
  const completedOvers = Math.floor(legalBalls / 6);
  const ballsInCurrentOver = legalBalls % 6;
  return `${completedOvers}.${ballsInCurrentOver}`;
}

export function calculateRunRate(runs, legalBalls) {
  if (!legalBalls || legalBalls <= 0) return 0;
  return Number(((runs * 6) / legalBalls).toFixed(2));
}

export async function ensureDemoMatch() {
  let match = await Match.findOne({ matchId: 'demo' });
  if (!match) {
    match = await Match.create({
      matchId: 'demo',
      title: 'India vs Australia - Live T20',
      teamA: 'IND',
      teamB: 'AUS',
      status: 'live',
      currentInnings: 1,
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      lastSeq: 0,
    });
  }
  return match;
}

export async function recordBall(matchId, delivery) {
  const match = await Match.findOne({ matchId });
  if (!match) {
    const err = new Error(`Match ${matchId} not found`);
    err.status = 404;
    throw err;
  }

  const isLegal = delivery.isLegal !== undefined ? Boolean(delivery.isLegal) : !['wide', 'noball'].includes(delivery.extraType);
  const runsToAdd = Number(delivery.runs || 0) + Number(delivery.extras || 0);
  const wicketToAdd = delivery.isWicket ? 1 : 0;

  const nextSeq = match.lastSeq + 1;
  const nextLegalBalls = match.legalBalls + (isLegal ? 1 : 0);
  const nextRuns = match.runs + runsToAdd;
  const nextWickets = match.wickets + wicketToAdd;

  // Over number (0-indexed for current over, or 1-indexed)
  // Using 1-indexed over: 1st over is legalBalls 1..6 -> Math.floor((legalBalls - 1) / 6) + 1
  const effectiveLegal = isLegal ? nextLegalBalls : Math.max(1, nextLegalBalls);
  const over = delivery.over ?? Math.floor((effectiveLegal - 1) / 6) + 1;
  const ballInOver = delivery.ballInOver ?? (((effectiveLegal - 1) % 6) + 1);
  const oversText = formatOvers(nextLegalBalls);
  const runRate = calculateRunRate(nextRuns, nextLegalBalls);

  match.lastSeq = nextSeq;
  match.runs = nextRuns;
  match.wickets = nextWickets;
  match.legalBalls = nextLegalBalls;
  await match.save();

  const ball = await Ball.create({
    matchId,
    seq: nextSeq,
    innings: delivery.innings || match.currentInnings,
    over,
    ballInOver,
    runs: Number(delivery.runs || 0),
    extras: Number(delivery.extras || 0),
    extraType: delivery.extraType || 'none',
    isLegal,
    isWicket: Boolean(delivery.isWicket),
    wicketType: delivery.wicketType || '',
    batsman: delivery.batsman || 'Batter',
    nonStriker: delivery.nonStriker || '',
    bowler: delivery.bowler || 'Bowler',
    commentary: delivery.commentary || '',
    totalRuns: nextRuns,
    totalWickets: nextWickets,
    oversText,
    runRate,
  });

  return { match, ball };
}

export async function getMatchStats(matchId) {
  const match = await Match.findOne({ matchId }).lean();
  if (!match) return null;

  const balls = await Ball.find({ matchId }).sort({ seq: 1 }).lean();
  const batters = {};
  const bowlers = {};

  for (const b of balls) {
    if (!batters[b.batsman]) {
      batters[b.batsman] = { name: b.batsman, runs: 0, balls: 0, fours: 0, sixes: 0, out: false };
    }
    if (b.extraType !== 'wide') {
      batters[b.batsman].balls += 1;
    }
    batters[b.batsman].runs += b.runs;
    if (b.runs === 4) batters[b.batsman].fours += 1;
    if (b.runs === 6) batters[b.batsman].sixes += 1;
    if (b.isWicket) batters[b.batsman].out = true;

    if (!bowlers[b.bowler]) {
      bowlers[b.bowler] = { name: b.bowler, balls: 0, runsConceded: 0, wickets: 0 };
    }
    if (b.isLegal) bowlers[b.bowler].balls += 1;
    bowlers[b.bowler].runsConceded += b.runs + b.extras;
    if (b.isWicket) bowlers[b.bowler].wickets += 1;
  }

  return {
    matchId: match.matchId,
    title: match.title,
    teamA: match.teamA,
    teamB: match.teamB,
    status: match.status,
    currentInnings: match.currentInnings,
    score: `${match.runs}/${match.wickets}`,
    overs: formatOvers(match.legalBalls),
    runRate: calculateRunRate(match.runs, match.legalBalls),
    totalBallsRecorded: balls.length,
    batters: Object.values(batters).sort((a, b) => b.runs - a.runs),
    bowlers: Object.values(bowlers).sort((a, b) => b.wickets - a.wickets),
  };
}
