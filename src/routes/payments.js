import express from 'express'
import { createPreference, webhook } from '../controllers/payments/payments.js'

const router = express.Router()
const baseUrl = '/payments'

router.post(`${baseUrl}/create-preference`, createPreference)
router.post(`${baseUrl}/webhook`, webhook)

const payments = router
export default payments
