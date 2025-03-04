import 'dotenv/config'
import express from 'express'
// import PDFDocument from 'pdfkit'
import morgan from 'morgan'
import { isAuthenticated, notFound } from './middleware/index.js'
import routes from '../src/routes/index.js'
import logger from './util/logger.js'

const app = express()

const apiRoot = '/api/v1/unapp-api'

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*')
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
  res.header('Access-Control-Allow-Headers', 'Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With, x-access-token')
  next()
})

app.use(express.json({ limit: '50mb' })) // for parsing application/json
app.use(express.urlencoded({ limit: '50mb', extended: true })) // for parsing application/x-www-form-urlencoded

app.use(morgan('dev'))
app.get('/', (req, res) => {
  res.json({
    message: 'api works!!',
    success: true
  })
})

// auth middleware
app.use(isAuthenticated)

// routes
app.use(`${apiRoot}`, routes)

app.use(notFound)

const port = process.env.PORT || 3000

const server = app.listen(port, async () => {
  logger.info(`Server is running on port ${port}`)
})

export { app, server }
