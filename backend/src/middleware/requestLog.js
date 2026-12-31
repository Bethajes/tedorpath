/**
 * One line of JSON per finished request.
 *
 * Path only: query strings carry search terms, and headers carry sessions.
 */
export function requestLog(req, res, next) {
  const started = process.hrtime.bigint()
  res.on('finish', () => {
    console.log(
      JSON.stringify({
        time: new Date().toISOString(),
        method: req.method,
        path: req.originalUrl.split('?')[0],
        status: res.statusCode,
        ms: Math.round(Number(process.hrtime.bigint() - started) / 1e6),
      }),
    )
  })
  next()
}
