// One place for error handling.
// Call fail(message, status) to stop a request with an error.
export function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}

// 4 arguments tells Express this is an error handler.
// 500 errors are logged, but their details are not sent to the user.
export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? "Something went wrong" : err.message });
}