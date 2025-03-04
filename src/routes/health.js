import express from 'express'
import {
  healthcheck
} from '../controllers/health/health.js'

const router = express.Router()

const baseUrl = '/healthcheck'
router.get(`${baseUrl}`, healthcheck)

const health = router
export default health
