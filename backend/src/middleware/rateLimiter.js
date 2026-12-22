const userTimestamps = new Map();

/**
 * Sliding-window rate limiter: max 5 messages per 10 seconds per user.
 */
export function chatRateLimiter(req, res, next) {
  const userId = req.user?.id || req.ip;
  const now = Date.now();
  const windowMs = 10_000;
  const maxRequests = 5;

  const timestamps = (userTimestamps.get(userId) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    return res.status(429).json({
      error: 'Rate limit exceeded: max 5 chat messages per 10 seconds',
    });
  }
  timestamps.push(now);
  userTimestamps.set(userId, timestamps);
  return next();
}
