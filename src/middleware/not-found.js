import HttpStatusCode from '../util/http-status-code.js'
const notFound = (req, res) => {
  res.status(HttpStatusCode.NOT_FOUND).end()
}

export {
  notFound
}
