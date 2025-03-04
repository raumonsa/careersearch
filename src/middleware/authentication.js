// import jwt from 'jsonwebtoken'
// import HttpStatusCode from '../util/http-status-code.js'
// import { errorHandler } from '../util/error-handler.js'
// const tok = process.env.TOKEN

const isAuthenticated = async (req, res, next) => {
  return next()
  // if (req.path === '/api/v1/unapp-api/users' || !tok) {
  //   return next()
  // }

  // // const auth = req.headers['x-access-token']
  // console.log('req ::::: ', req)
  // const authHeader = req.get('Authorization')
  // const authHeader2 = req.get('x-access-token')
  // // console.log(' auth :::::: ', auth)
  // console.log(' authHeader :::::: ', authHeader)
  // console.log('authHeader2 :::: ', authHeader2)
  // // console.log('req :::: ', req.get('authorization'))
  // if (!authHeader) {
  //   const error = new Error('Not authorization header.')
  //   error.statusCode = HttpStatusCode.UNAUTHORIZED
  //   return next(error)
  // }

  // const token = authHeader.split(' ')[1]
  // try {
  //   const decodedToken = await jwt.verify(token, process.env.API_JWT_SECRET)
  //   if (!decodedToken) {
  //     return res.status(HttpStatusCode.UNAUTHORIZED).json({
  //       message: 'Invalid token'
  //     })
  //   }

  //   console.log('decodedToken :::: ', decodedToken)
  //   req.jwt = decodedToken
  //   next()
  // } catch (err) {
  //   errorHandler(err, req, res, next)
  // }
}

export {
  isAuthenticated
}
