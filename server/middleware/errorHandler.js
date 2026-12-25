/** An error that is safe to show to API clients. */
export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function notFound(req, res, next) {
  next(new HttpError(404, 'not_found', 'No API route matches this request.'));
}

// Express recognises error handlers by their four arguments.
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 600 ? error.status : 500;
  if (status >= 500) console.error(error);
  res.status(status).json({
    error: {
      status,
      code: error instanceof HttpError ? error.code : status >= 500 ? 'internal_error' : 'bad_request',
      message: error instanceof HttpError ? error.message : 'The request could not be processed.',
    },
  });
}
