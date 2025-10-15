// Archivo: src/routes/scores/scores.js
import express from 'express'
import { getNemScoreByValue, getAllNemScores } from '../controllers/scores/scores.js'

const router = express.Router()

const baseUrl = '/scores'
router.get(`${baseUrl}`, getNemScoreByValue)
router.get(`${baseUrl}/list-nem`, getAllNemScores)

const scores = router
export default scores
