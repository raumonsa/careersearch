import express from 'express'
import { sendMessage, getChatStatus, getMapData } from '../controllers/chat/chat.js'

const router = express.Router()
router.post('/chat/message', sendMessage)
router.get('/chat/status/:email', getChatStatus)
router.get('/chat/map', getMapData)

export default router
