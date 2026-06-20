import { MercadoPagoConfig, Preference, Payment, PreApproval } from 'mercadopago'

const client = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN })

const PRODUCTOS = {
  extra_reco: {
    id: 'extra_reco',
    title: 'Recomendación adicional - Career Search',
    unit_price: 990,
    quantity: 1,
    currency_id: 'CLP'
  }
}

const BASE_URL = process.env.API_BASE_URL || 'https://unapp-api.syscode.cloud'
const FRONTEND_URL = process.env.FRONTEND_BASE_URL || 'https://unapp.syscode.cloud'

export const crearPreferencia = async ({ tipo, email }) => {
  const item = PRODUCTOS[tipo]
  if (!item) throw new Error(`Tipo de producto inválido: ${tipo}`)

  const isLocalTunnel = BASE_URL.includes('loca.lt') || BASE_URL.includes('ngrok') || BASE_URL.includes('localhost')
  const isLocalhost = FRONTEND_URL.includes('localhost') || FRONTEND_URL.includes('127.0.0.1')

  const body = {
    items: [{ ...item }],
    payer: { email },
    back_urls: {
      success: `${FRONTEND_URL}/payment-result?status=success&tipo=${tipo}`,
      failure: `${FRONTEND_URL}/payment-result?status=failure&tipo=${tipo}`,
      pending: `${FRONTEND_URL}/payment-result?status=pending&tipo=${tipo}`
    },
    ...(!isLocalhost ? { auto_return: 'approved' } : {}),
    external_reference: `${tipo}|${email}`,
    metadata: { email, tipo },
    ...(isLocalTunnel ? {} : { notification_url: `${BASE_URL}/api/v1/unapp-api/payments/webhook` })
  }

  const preference = new Preference(client)
  const result = await preference.create({ body })
  console.log('✅ Preferencia creada:', result?.id)
  return result
}

export const crearSuscripcion = async ({ email }) => {
  const isLocalTunnel = BASE_URL.includes('loca.lt') || BASE_URL.includes('ngrok') || BASE_URL.includes('localhost')
  // MP PreApproval exige HTTPS en back_url — si el frontend es localhost usamos la URL de producción
  const safeBackUrl = FRONTEND_URL.startsWith('https') ? FRONTEND_URL : 'https://unapp.syscode.cloud'

  const body = {
    back_url: `${safeBackUrl}/payment-result?status=success&tipo=premium`,
    reason: 'Plan Premium Career Search - 10 recomendaciones IA + Sofía',
    external_reference: email,
    payer_email: email,
    auto_recurring: {
      frequency: 1,
      frequency_type: 'months',
      transaction_amount: 4990,
      currency_id: 'CLP'
    },
    status: 'pending',
    ...(isLocalTunnel ? {} : { notification_url: `${BASE_URL}/api/v1/unapp-api/payments/webhook` })
  }

  const preApproval = new PreApproval(client)
  const result = await preApproval.create({ body })
  console.log('✅ Suscripción creada:', result?.id)
  return result
}

export const cancelarSuscripcion = async (subscriptionId) => {
  const preApproval = new PreApproval(client)
  return await preApproval.update({ id: subscriptionId, body: { status: 'cancelled' } })
}

export const obtenerSuscripcion = async (subscriptionId) => {
  const preApproval = new PreApproval(client)
  return await preApproval.get({ id: subscriptionId })
}

export const obtenerPago = async (paymentId) => {
  const payment = new Payment(client)
  return await payment.get({ id: paymentId })
}
