import express from 'express'
import { sendMessage, getChatStatus } from '../controllers/chat/chat.js'

const router = express.Router()
router.post('/chat/message', sendMessage)
router.get('/chat/status/:email', getChatStatus)

export default router
