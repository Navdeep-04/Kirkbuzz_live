import { Router } from 'express';
import { ChatMessage } from '../models/ChatMessage.js';
import { authMiddleware } from '../middleware/auth.js';
import { chatRateLimiter } from '../middleware/rateLimiter.js';
import { moderateChatMessage } from '../services/aiService.js';
import { broadcastToMatch } from '../ws/wsHub.js';

const router = Router();

router.get('/:id/chat', async (req, res, next) => {
  try {
    const messages = await ChatMessage.find({ matchId: req.params.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json({ messages: messages.reverse() });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/chat', authMiddleware, chatRateLimiter, async (req, res, next) => {
  try {
    const { text } = req.body || {};
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'text is required' });
    }

    const moderation = await moderateChatMessage(text.trim());
    if (!moderation.allowed) {
      return res.status(422).json({ error: moderation.reason || 'Message blocked by moderation' });
    }

    const msg = await ChatMessage.create({
      matchId: req.params.id,
      userId: req.user.id,
      userName: req.user.name,
      text: text.trim(),
    });

    broadcastToMatch(req.params.id, {
      type: 'chat',
      message: msg.toObject(),
    });

    return res.status(201).json({ message: msg });
  } catch (err) {
    return next(err);
  }
});

export default router;
