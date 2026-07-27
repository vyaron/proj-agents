import type { NextFunction, Request, Response } from 'express'

// Stable error shape per `.rule/error-handling-rules.md`:
//   { error: { code, message, details? }, requestId }
// Internal details stay in the log, never in the response.

export type ErrorBody = {
  error: {
    code: string
    message: string
    details?: unknown
  }
  requestId: string
}

export class AppError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'AppError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function validationError(message: string, details?: unknown): AppError {
  return new AppError(400, 'validation_error', message, details)
}

export function notFoundError(message: string): AppError {
  return new AppError(404, 'not_found', message)
}

export function toErrorBody(error: AppError, requestId: string): ErrorBody {
  return {
    error: {
      code: error.code,
      message: error.message,
      ...(error.details === undefined ? {} : { details: error.details })
    },
    requestId
  }
}

// Correlation id for support/debugging. Attached by `attachRequestId` and echoed
// in every error response.
declare module 'express-serve-static-core' {
  interface Request {
    requestId: string
  }
}

export function attachRequestId(req: Request, res: Response, next: NextFunction): void {
  req.requestId = crypto.randomUUID()
  res.setHeader('x-request-id', req.requestId)
  next()
}

export function errorHandler(error: unknown, req: Request, res: Response, _next: NextFunction): void {
  const requestId = req.requestId ?? 'unknown'

  if (error instanceof AppError) {
    res.status(error.status).json(toErrorBody(error, requestId))
    return
  }

  // Unexpected: log with context, return a safe generic message.
  console.error(JSON.stringify({
    level: 'error',
    operation: `${req.method} ${req.path}`,
    requestId,
    message: error instanceof Error ? error.message : String(error)
  }))

  res.status(500).json(toErrorBody(
    new AppError(500, 'internal_error', 'Something failed while handling the request.'),
    requestId
  ))
}
