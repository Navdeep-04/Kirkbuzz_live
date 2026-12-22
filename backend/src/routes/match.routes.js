import { Router } from 'express';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { emitNextBall } from '../services/simulatorService.js';
import { ensureDemoMatch } from '../services/matchService.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    await ensureDemoMatch();
    const matches = await Match.find().sort({ createdAt: -1 }).lean();
    res.json({ matches });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/balls', async (req, res, next) => {
  try {
    const since = Number(req.query.since ?? 0);
    const filter = { matchId: req.params.id };
    if (!Number.isNaN(since) && since > 0) {
      filter.seq = { $gt: since };
    }
    const balls = await Ball.find(filter).sort({ seq: 1 }).lean();
    res.json({ balls });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/simulate', authMiddleware, requireRole('admin'), async (req, res, next) => {
  try {
    const customDelivery = req.body && Object.keys(req.body).length > 0 ? req.body : null;
    const ball = await emitNextBall(req.params.id, customDelivery);
    if (!ball) {
      return res.status(404).json({ error: 'Match not found' });
    }
    return res.status(201).json({ ball });
  } catch (err) {
    return next(err);
  }
});

export default router;
