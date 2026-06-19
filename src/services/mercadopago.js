import { MercadoPagoConfig, Preference, Payment } from 'mercadopago'

const client = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN })

const PRODUCTOS = {
  extra_reco: {
    id: 'extra_reco',
    title: 'Recomendación adicional - Career Search',
    unit_price: 990,
    quantity: 1,
    currency_id: 'CLP'
  },
  premium: {
    id: 'premium_mensual',
    title: 'Plan Premium mensual - Career Search (10 recomendaciones)',
    unit_price: 4990,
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

  console.log('🛒 Creando preferencia MP:', JSON.stringify(body, null, 2))
  console.log('🔑 Token MP (primeros 20 chars):', process.env.MP_ACCESS_TOKEN?.substring(0, 20))

  const preference = new Preference(client)
  try {
    const result = await preference.create({ body })
    console.log('✅ Preferencia creada:', result?.id)
    return result
  } catch (err) {
    console.error('❌ Error MP SDK:', JSON.stringify(err, null, 2))
    throw err
  }
}

export const obtenerPago = async (paymentId) => {
  const payment = new Payment(client)
  return await payment.get({ id: paymentId })
}
