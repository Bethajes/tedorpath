import multer from 'multer'

import { HttpError } from './http.js'

/** One in-memory file per request, with multer's errors turned into ours. */
export function singleFile(field, maxBytes) {
  const middleware = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes, files: 1, fields: 5, fieldSize: 1000 },
  }).single(field)

  return (req, res, next) =>
    middleware(req, res, (error) => {
      if (error?.code === 'LIMIT_FILE_SIZE') {
        next(new HttpError(413, 'FILE_TOO_LARGE', `Choose a file under ${maxBytes / 1024 / 1024} MB.`))
      } else if (error) {
        next(new HttpError(400, 'INVALID_UPLOAD', 'That file could not be read. Please try again.'))
      } else if (!req.file?.buffer?.length) {
        next(new HttpError(400, 'FILE_REQUIRED', 'Choose a file to upload.'))
      } else next()
    })
}
