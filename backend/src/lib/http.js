/** Small HTTP helpers shared by every module written after the first release. */

/** An expected failure with a message that is safe to show to the caller. */
export class HttpError extends Error {
  constructor(status, code, message, fields) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export const notFound = (what = 'Record') => new HttpError(404, 'NOT_FOUND', `${what} not found.`)
export const conflict = (code, message) => new HttpError(409, code, message)

export function sendError(res, status, code, message, fields) {
  res.status(status).json({
    success: false,
    error: fields ? { code, message, fields } : { code, message },
  })
}

/** Runs a handler and sends whatever it returns in the standard envelope. */
export function handle(fn, status = 200) {
  return async (req, res) => {
    const data = await fn(req, res)
    if (!res.headersSent) res.status(status).json({ success: true, data: data ?? null })
  }
}

/** Parses with a zod schema or throws a 400 the form can highlight. */
export function parse(schema, value) {
  const result = schema.safeParse(value ?? {})
  if (result.success) return result.data
  throw new HttpError(
    400,
    'VALIDATION_ERROR',
    'Please check the highlighted fields.',
    result.error.issues.map((issue) => ({
      field: issue.path.join('.') || '_',
      message: issue.message,
    })),
  )
}

export function paginated(items, { page, limit }, total) {
  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  }
}

export const skipTake = ({ page, limit }) => ({ skip: (page - 1) * limit, take: limit })
