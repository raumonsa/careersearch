import express from 'express'
import { createPreference, webhook, cancelSubscription } from '../controllers/payments/payments.js'

const router = express.Router()
const baseUrl = '/payments'

router.post(`${baseUrl}/create-preference`, createPreference)
router.post(`${baseUrl}/webhook`, webhook)
router.post(`${baseUrl}/cancel-subscription`, cancelSubscription)

const payments = router
export default payments
