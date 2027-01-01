import type { Request, Response, NextFunction } from 'express';

/**
 * Prevent pasted user text from closing XML delimiter blocks in prompts.
 */
export function sanitizeForDelimiter(input: string): string {
  return input
    .replace(/<\/?\s*untrusted_client_request\s*>/gi, '[escaped-tag]')
    .replace(/<\/?\s*untrusted_client_reply\s*>/gi, '[escaped-tag]')
    .replace(/<\/?\s*existing_brief\s*>/gi, '[escaped-tag]');
}

/**
 * Strict safe ID validator preventing path traversal or malformed identifiers.
 */
export function isValidProjectId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,64}$/.test(id);
}

/**
 * Lightweight defensive security headers for Express responses.
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
}

interface RateBucket {
  count: number;
  resetAt: number;
}

/**
 * Sliding-window per-IP rate limiter for AI endpoints to protect quota.
 */
export function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, RateBucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const existing = buckets.get(ip);

    if (!existing || now >= existing.resetAt) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      const retrySec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      res.status(429).json({
        error: `Rate limit reached. Retry in ${retrySec}s or use the offline Rule Engine.`,
      });
      return;
    }

    existing.count++;
    next();
  };
}
