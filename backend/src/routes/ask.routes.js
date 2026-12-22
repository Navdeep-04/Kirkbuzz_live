import { Router } from 'express';
import { getMatchStats } from '../services/matchService.js';
import { answerMatchQuestion } from '../services/aiService.js';

const router = Router();

router.post('/:id/ask', async (req, res, next) => {
  try {
    const { question } = req.body || {};
    if (!question || !question.trim()) {
      return res.status(400).json({ error: 'question is required' });
    }
    const stats = await getMatchStats(req.params.id);
    if (!stats) {
      return res.status(404).json({ error: 'Match not found' });
    }
    const answer = await answerMatchQuestion(stats, question.trim());
    return res.json({ answer });
  } catch (err) {
    return next(err);
  }
});

export default router;
