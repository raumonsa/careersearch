import { crearPreferencia, crearSuscripcion, cancelarSuscripcion, obtenerSuscripcion, obtenerPago } from '../../services/mercadopago.js'
import { Users } from '../../models/users/users.js'
import { sequelize } from '../../util/database.js'
import HttpStatusCode from '../../util/http-status-code.js'

export const createPreference = async (req, res) => {
  const { email, tipo } = req.body
  try {
    if (!email || !tipo) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: 'Los campos email y tipo son obligatorios (extra_reco | premium)'
      })
    }
    if (!['extra_reco', 'premium'].includes(tipo)) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: 'tipo debe ser extra_reco o premium'
      })
    }

    const user = await Users.findOne({ where: { email } })
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({ success: false, message: 'Usuario no encontrado' })
    }

    if (tipo === 'premium') {
      const suscripcion = await crearSuscripcion({ email })
      return res.status(HttpStatusCode.OK).json({
        success: true,
        init_point: suscripcion.init_point,
        sandbox_init_point: suscripcion.sandbox_init_point,
        subscription_id: suscripcion.id
      })
    }

    // extra_reco — pago único
    const preference = await crearPreferencia({ tipo, email })
    return res.status(HttpStatusCode.OK).json({
      success: true,
      init_point: preference.init_point,
      sandbox_init_point: preference.sandbox_init_point,
      preference_id: preference.id
    })
  } catch (error) {
    console.error('Error creando preferencia/suscripción MP:', error)
    res.status(HttpStatusCode.INTERNAL_SERVER_ERROR).json({ success: false, message: 'Error al crear el pago' })
  }
}

const activarPremium = async (email, subscriptionId = null) => {
  const renovacion = new Date()
  renovacion.setMonth(renovacion.getMonth() + 1)
  await Users.update(
    {
      plan_rol: 'premium',
      reco_limite: 10,
      reco_usadas: 0,
      plan_renovacion: renovacion,
      chat_limite: 30,
      chat_mensajes_usados: 0,
      ...(subscriptionId ? { mp_subscription_id: subscriptionId } : {})
    },
    { where: { email } }
  )
  console.log(`✅ Premium activado: ${email} | renovación: ${renovacion.toISOString()}`)
}

export const webhook = async (req, res) => {
  try {
    const { type, data } = req.body

    if (type === 'test') return res.sendStatus(200)

    // ── Suscripciones recurrentes ──────────────────────────────────────────
    if (type === 'subscription_preapproval') {
      const preapprovalId = data?.id
      if (!preapprovalId) return res.sendStatus(200)

      const suscripcion = await obtenerSuscripcion(preapprovalId)
      const email = suscripcion.external_reference || suscripcion.payer?.email
      if (!email) return res.sendStatus(200)

      if (suscripcion.status === 'authorized') {
        await activarPremium(email, preapprovalId)
      }

      if (suscripcion.status === 'cancelled' || suscripcion.status === 'paused') {
        await Users.update(
          { plan_rol: 'free', reco_limite: 3, chat_limite: 3, plan_renovacion: null, mp_subscription_id: null },
          { where: { email } }
        )
        console.log(`⛔ Premium cancelado vía MP: ${email}`)
      }

      return res.sendStatus(200)
    }

    // ── Pagos (extra_reco + renovaciones automáticas de suscripción) ───────
    if (type === 'subscription_authorized_payment') {
      // Pago automático mensual de suscripción
      const preapprovalId = data?.preapproval_id || data?.id
      if (!preapprovalId) return res.sendStatus(200)

      const user = await Users.findOne({ where: { mp_subscription_id: preapprovalId } })
      if (user) {
        await activarPremium(user.email, preapprovalId)
        console.log(`🔄 Renovación automática: ${user.email}`)
      }
      return res.sendStatus(200)
    }

    if (type !== 'payment') return res.sendStatus(200)

    const paymentId = data?.id
    if (!paymentId) return res.sendStatus(200)

    const pago = await obtenerPago(paymentId)
    if (pago.status !== 'approved') return res.sendStatus(200)

    // Si el pago viene de una suscripción, buscar usuario por mp_subscription_id
    if (pago.preapproval_id) {
      const user = await Users.findOne({ where: { mp_subscription_id: pago.preapproval_id } })
      if (user) {
        await activarPremium(user.email, pago.preapproval_id)
        console.log(`🔄 Renovación vía payment: ${user.email}`)
      }
      return res.sendStatus(200)
    }

    // Pago único (extra_reco)
    let email = pago.metadata?.email
    let tipo = pago.metadata?.tipo

    if ((!email || !tipo) && pago.external_reference) {
      const parts = pago.external_reference.split('|')
      if (parts.length === 2) { tipo = parts[0]; email = parts[1] }
    }

    if (!email || !tipo) {
      console.error('Webhook MP: no se pudo obtener email/tipo', { metadata: pago.metadata, external_reference: pago.external_reference })
      return res.sendStatus(200)
    }

    const user = await Users.findOne({ where: { email } })
    if (!user) return res.sendStatus(200)

    if (tipo === 'extra_reco') {
      await Users.update(
        { reco_creditos_extra: (user.reco_creditos_extra ?? 0) + 1 },
        { where: { email } }
      )
      console.log(`✅ Extra reco agregada: ${email}`)
    }

    console.log(`✅ Pago aprobado: ${tipo} para ${email}`)
    res.sendStatus(200)
  } catch (error) {
    console.error('Error en webhook MP:', error)
    res.sendStatus(200)
  }
}

export const cancelSubscription = async (req, res) => {
  const { email } = req.body
  if (!email) return res.status(400).json({ success: false, message: 'email requerido' })

  try {
    const user = await Users.findOne({ where: { email } })
    if (!user) return res.status(404).json({ success: false, message: 'Usuario no encontrado' })
    if (user.plan_rol !== 'premium') return res.status(400).json({ success: false, message: 'El usuario no tiene plan premium' })

    if (user.mp_subscription_id) {
      await cancelarSuscripcion(user.mp_subscription_id)
    }

    await Users.update(
      { plan_rol: 'free', reco_limite: 3, chat_limite: 3, plan_renovacion: null, mp_subscription_id: null },
      { where: { email } }
    )

    return res.json({ success: true, message: 'Suscripción cancelada correctamente' })
  } catch (error) {
    console.error('Error cancelando suscripción:', error)
    return res.status(500).json({ success: false, message: 'Error al cancelar la suscripción' })
  }
}
