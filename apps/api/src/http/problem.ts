import type { ErrorRequestHandler, RequestHandler, Response } from 'express'
import * as z from 'zod'

// RFC 9457 Problem Details, as defined by ProblemDetails in docs/api/openapi.yaml.
export type Problem = {
  type: string
  title: string
  status: number
  detail?: string
  errors?: Record<string, string[]>
}

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly title: string,
    readonly detail?: string,
    readonly errors?: Record<string, string[]>,
  ) {
    super(detail ?? title)
    this.name = 'HttpError'
  }
}

export function sendProblem(res: Response, problem: Omit<Problem, 'type'>) {
  res
    .status(problem.status)
    .type('application/problem+json')
    .json({ type: 'about:blank', ...problem })
}

export const notFoundHandler: RequestHandler = () => {
  throw new HttpError(404, 'Not Found', 'ไม่พบ endpoint นี้')
}

// Last middleware: turns every error into Problem Details. Internal details (stack, SQL) are logged only.
export const problemHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof z.ZodError) {
    return sendProblem(res, {
      status: 400,
      title: 'Bad Request',
      detail: 'ข้อมูลไม่ผ่านการตรวจสอบ',
      errors: z.flattenError(err).fieldErrors as Record<string, string[]>,
    })
  }
  if (err instanceof HttpError) {
    return sendProblem(res, { status: err.status, title: err.title, detail: err.detail, errors: err.errors })
  }
  // body-parser: malformed JSON
  if (err?.type === 'entity.parse.failed') {
    return sendProblem(res, { status: 400, title: 'Bad Request', detail: 'รูปแบบ JSON ไม่ถูกต้อง' })
  }
  console.error(`[api] ${req.method} ${req.originalUrl} failed:`, err)
  return sendProblem(res, { status: 500, title: 'Internal Server Error', detail: 'เกิดข้อผิดพลาดภายในระบบ' })
}
