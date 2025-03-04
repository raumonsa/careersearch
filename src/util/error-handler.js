import HttpStatusCode from './http-status-code.js'

export const errorHandler = (error, req, res, next) => {
  if (error?.message) {
    res.status(HttpStatusCode.BAD_REQUEST).json({
      message: error.message,
      success: false
    })
  } else {
    if (error) {
      if (!error.statusCode) {
        error.statusCode = HttpStatusCode.INTERNAL_SERVER_ERROR
      }
    } else {
      // Handle the situation when error is undefined
      // Maybe create a new error object with a default status code
      error = {
        statusCode: HttpStatusCode.INTERNAL_SERVER_ERROR,
        message: 'Unknown error'
      }
    }
    next(error)
  }
}
