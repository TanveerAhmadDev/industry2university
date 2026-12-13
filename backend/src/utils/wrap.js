// Wraps async handlers so thrown errors reach the Express error handler
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// Wraps every function of a controller object
const wrapAll = (controller) =>
  Object.fromEntries(
    Object.entries(controller).map(([name, fn]) => [name, asyncHandler(fn)])
  );

module.exports = { asyncHandler, wrapAll };
