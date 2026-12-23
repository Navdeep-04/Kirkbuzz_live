import { env } from '../config/env.js';

const BLOCKED_TERMS = ['idiot', 'stupid', 'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'kill yourself'];

async function callGemini(prompt) {
  if (!env.llmApiKey) return null;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.llmModel}:generateContent?key=${env.llmApiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 200 },
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}

export async function generateBallCommentary(ball) {
  const fallback = ball.isWicket
    ? `OUT! ${ball.bowler} strikes, ${ball.batsman} departs (${ball.wicketType || 'caught'})!`
    : ball.runs === 6
      ? `SIX! ${ball.batsman} launches ${ball.bowler} into the stands!`
      : ball.runs === 4
        ? `FOUR! Crisp boundary by ${ball.batsman} off ${ball.bowler}.`
        : `${ball.bowler} to ${ball.batsman}, ${ball.runs + ball.extras} run${ball.runs + ball.extras === 1 ? '' : 's'}.`;

  if (!env.llmApiKey) return fallback;

  try {
    const prompt = `Write ONE short, exciting cricket commentary line (max 20 words) using ONLY this ball data. Do not invent any extra stats:\n${JSON.stringify({
      over: `${ball.over}.${ball.ballInOver}`,
      bowler: ball.bowler,
      batsman: ball.batsman,
      runs: ball.runs,
      extras: ball.extras,
      extraType: ball.extraType,
      isWicket: ball.isWicket,
      wicketType: ball.wicketType,
    })}`;
    const text = await callGemini(prompt);
    return text || fallback;
  } catch {
    return fallback;
  }
}

export async function moderateChatMessage(text) {
  const lower = text.toLowerCase();
  if (BLOCKED_TERMS.some((term) => lower.includes(term))) {
    return { allowed: false, reason: 'Message contains abusive or inappropriate language.' };
  }
  if (!env.llmApiKey) return { allowed: true };

  try {
    const prompt = `Is the following fan chat message abusive, hateful, or harassing? Reply with ONLY "ALLOW" or "BLOCK".\nMessage: "${text}"`;
    const verdict = await callGemini(prompt);
    if (verdict && verdict.toUpperCase().includes('BLOCK')) {
      return { allowed: false, reason: 'Message flagged by AI moderation.' };
    }
    return { allowed: true };
  } catch {
    return { allowed: true };
  }
}

export async function answerMatchQuestion(stats, question) {
  if (!stats || stats.totalBallsRecorded === 0) {
    return 'No deliveries have been recorded yet for this match, so I cannot answer that from match data.';
  }

  if (!env.llmApiKey) {
    const q = question.toLowerCase();
    if (q.includes('score') || q.includes('total')) {
      return `${stats.title} is currently ${stats.score} in ${stats.overs} overs (RR: ${stats.runRate}).`;
    }
    if (q.includes('top scorer') || q.includes('most runs') || q.includes('batsman') || q.includes('batter')) {
      const top = stats.batters[0];
      return top
        ? `The top scorer is ${top.name} with ${top.runs} runs off ${top.balls} balls (${top.fours} fours, ${top.sixes} sixes).`
        : 'No batting stats are available yet.';
    }
    if (q.includes('wicket') || q.includes('bowler')) {
      const topBowler = stats.bowlers[0];
      return topBowler
        ? `The leading bowler is ${topBowler.name} with ${topBowler.wickets} wicket(s) for ${topBowler.runsConceded} runs.`
        : 'No bowling stats are available yet.';
    }
    return 'I can only answer questions about the recorded match score, batters, and bowlers in this match. I cannot answer that from the available data.';
  }

  try {
    const prompt = `You are Krikbuzz AI. Answer the user's question using ONLY the JSON match data below.
Rules:
1. NEVER invent any number, player, or event not present in the JSON.
2. If the JSON does not contain enough information to answer, say: "I cannot answer that from the recorded match data."
3. Keep the answer concise (1-3 sentences).

Match Data:
${JSON.stringify(stats)}

Question: ${question}`;
    const answer = await callGemini(prompt);
    return answer || 'I cannot answer that from the recorded match data.';
  } catch {
    return 'Unable to reach AI service right now. Please try again.';
  }
}

export async function generateInningsSummary(stats) {
  const topBatter = stats?.batters?.[0];
  const topBowler = stats?.bowlers?.[0];
  const fallbackHighlights = [
    `Innings finished at ${stats.score} in ${stats.overs} overs (RR ${stats.runRate}).`,
    topBatter ? `Top scorer: ${topBatter.name} with ${topBatter.runs} (${topBatter.balls}b).` : 'Solid team batting effort.',
    topBowler ? `Pick of the bowlers: ${topBowler.name} with ${topBowler.wickets} wicket(s).` : 'Disciplined bowling display.',
  ];
  if (!env.llmApiKey) return fallbackHighlights;

  try {
    const prompt = `Give exactly 3 short bullet-point highlights of this innings using ONLY this data:\n${JSON.stringify(stats)}`;
    const text = await callGemini(prompt);
    if (!text) return fallbackHighlights;
    const lines = text
      .split('\n')
      .map((l) => l.replace(/^[-*•\d.]+\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 3);
    return lines.length === 3 ? lines : fallbackHighlights;
  } catch {
    return fallbackHighlights;
  }
}
