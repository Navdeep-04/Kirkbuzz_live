import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { createPrediction, getLeaderboard } from '../services/predictionService.js';

const router = Router();

router.post('/:id/predictions', authMiddleware, async (req, res, next) => {
  try {
    const { innings = 1, over, bucket } = req.body || {};
    if (over === undefined || !bucket) {
      return res.status(400).json({ error: 'over and bucket are required' });
    }
    const prediction = await createPrediction({
      matchId: req.params.id,
      userId: req.user.id,
      userName: req.user.name,
      innings: Number(innings),
      over: Number(over),
      bucket,
    });
    return res.status(201).json({ prediction });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id/leaderboard', async (req, res, next) => {
  try {
    const leaderboard = await getLeaderboard(req.params.id);
    res.json({ leaderboard });
  } catch (err) {
    next(err);
  }
});

export default router;
