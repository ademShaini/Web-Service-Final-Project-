/**
 * Async Error Wrapper
 * Wraps async functions to automatically catch errors and pass to error handler
 */

const catchAsync = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
};

module.exports = catchAsync;