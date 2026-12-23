import { Prediction } from '../models/Prediction.js';
import { Match } from '../models/Match.js';

export const BUCKET_ORDER = ['0-5', '6-10', '11+'];

export function getBucketForRuns(runs) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

export function scoreBucket(predictedBucket, actualBucket) {
  if (predictedBucket === actualBucket) return 10;
  const idxP = BUCKET_ORDER.indexOf(predictedBucket);
  const idxA = BUCKET_ORDER.indexOf(actualBucket);
  if (idxP !== -1 && idxA !== -1 && Math.abs(idxP - idxA) === 1) return 3;
  return 0;
}

export async function createPrediction({ matchId, userId, userName, innings, over, bucket }) {
  if (!BUCKET_ORDER.includes(bucket)) {
    const err = new Error('Invalid bucket. Must be 0-5, 6-10, or 11+');
    err.status = 400;
    throw err;
  }

  const match = await Match.findOne({ matchId });
  if (!match) {
    const err = new Error(`Match ${matchId} not found`);
    err.status = 404;
    throw err;
  }

  // Current over (1-indexed): if legalBalls == 0, over 1 hasn't started yet?
  // Once legalBalls > (over - 1) * 6, that over has started and is locked.
  const currentInnings = match.currentInnings || 1;
  const currentOverStarted = Math.floor(match.legalBalls / 6) + (match.legalBalls % 6 > 0 ? 1 : 0);

  if (innings < currentInnings || (innings === currentInnings && over <= currentOverStarted)) {
    const err = new Error(`Over ${over} in innings ${innings} has already started and is locked`);
    err.status = 409;
    throw err;
  }

  try {
    const prediction = await Prediction.create({
      matchId,
      userId,
      userName,
      innings,
      over,
      bucket,
    });
    return prediction;
  } catch (error) {
    if (error.code === 11000) {
      const err = new Error('You have already submitted a prediction for this over');
      err.status = 409;
      throw err;
    }
    throw error;
  }
}

export async function scoreOverPredictions(matchId, innings, over, runsInOver) {
  const actualBucket = getBucketForRuns(runsInOver);
  const pending = await Prediction.find({ matchId, innings, over, status: 'pending' });
  for (const pred of pending) {
    pred.pointsAwarded = scoreBucket(pred.bucket, actualBucket);
    pred.status = 'scored';
    await pred.save();
  }
  return { actualBucket, scoredCount: pending.length };
}

export async function getLeaderboard(matchId) {
  const rows = await Prediction.aggregate([
    { $match: { matchId } },
    {
      $group: {
        _id: '$userId',
        userName: { $first: '$userName' },
        points: { $sum: '$pointsAwarded' },
        predictionsCount: { $sum: 1 },
      },
    },
    { $sort: { points: -1, predictionsCount: 1 } },
    { $limit: 50 },
  ]);

  return rows.map((r, idx) => ({
    rank: idx + 1,
    userId: r._id.toString(),
    name: r.userName,
    points: r.points,
    predictionsCount: r.predictionsCount,
  }));
}
