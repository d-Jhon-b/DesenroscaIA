import type { NextFunction, Request, Response } from 'express';

export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const startedAt = Date.now();
  const origin = req.headers.origin ?? 'same-origin';

  console.info(
    `[HTTP IN] ${req.method} ${req.originalUrl} | Origin: ${origin} | IP: ${req.ip ?? 'unknown'}`
  );

  res.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    const logFn = res.statusCode >= 500 ? console.error : res.statusCode >= 400 ? console.warn : console.info;
    logFn(
      `[HTTP OUT] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms)`
    );
  });

  next();
}
