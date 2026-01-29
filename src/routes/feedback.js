// Archivo: src/routes/scores/scores.js
import express from 'express'
import { createFeedback, getCategories, hasSentFeedback } from '../controllers/feedback/feedback.js'
import { sumInfoMetrics } from '../controllers/users/users.js'

const router = express.Router()

const baseUrl = '/feedback'
router.get(`${baseUrl}/categories`,getCategories )
router.post(`${baseUrl}/:email`,createFeedback )
router.get(`${baseUrl}/has-sent/:email`,hasSentFeedback )
router.put(`${baseUrl}/contar-metrica`,sumInfoMetrics )


const feedback = router
export default feedback
