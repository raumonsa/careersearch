import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import { isAuthenticated, notFound } from './middleware/index.js'
import routes from '../src/routes/index.js'
import logger from './util/logger.js'

const app = express()

// Configuración de CORS
const corsOptions = {
  origin: 'http://localhost:5173', // tu frontend
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}
app.use(cors(corsOptions))

// Manejo explícito de OPTIONS (muy importante!)
app.options('*', cors(corsOptions))

app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ limit: '50mb', extended: true }))
app.use(morgan('dev'))

const apiRoot = '/api/v1/unapp-api'

app.get('/', (req, res) => {
  res.json({
    message: 'api works!!',
    success: true
  })
})

// auth middleware
app.use(isAuthenticated)

// routes
app.use(apiRoot, routes)

app.use(notFound)

const port = process.env.PORT || 3000

const server = app.listen(port, async () => {
  logger.info(`Server is running on port ${port}`)
})

export { app, server }
