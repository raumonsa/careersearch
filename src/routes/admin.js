import express from 'express'
import { getAdminStats } from '../controllers/admin/admin.js'

const router = express.Router()
router.get('/admin/stats/:email', getAdminStats)

export default router
