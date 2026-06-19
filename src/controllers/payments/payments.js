import { crearPreferencia, obtenerPago } from '../../services/mercadopago.js'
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

    const preference = await crearPreferencia({ tipo, email })

    res.status(HttpStatusCode.OK).json({
      success: true,
      init_point: preference.init_point,
      sandbox_init_point: preference.sandbox_init_point,
      preference_id: preference.id
    })
  } catch (error) {
    console.error('Error creando preferencia MP:', error)
    res.status(HttpStatusCode.INTERNAL_SERVER_ERROR).json({ success: false, message: 'Error al crear preferencia de pago' })
  }
}

export const webhook = async (req, res) => {
  try {
    const { type, data } = req.body

    // MP envía primero un test_ipn, ignorarlo
    if (type === 'test') return res.sendStatus(200)

    if (type !== 'payment') return res.sendStatus(200)

    const paymentId = data?.id
    if (!paymentId) return res.sendStatus(200)

    const pago = await obtenerPago(paymentId)

    if (pago.status !== 'approved') return res.sendStatus(200)

    let email = pago.metadata?.email
    let tipo = pago.metadata?.tipo

    // fallback: leer desde external_reference "tipo|email"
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
    } else if (tipo === 'premium') {
      const renovacion = new Date()
      renovacion.setMonth(renovacion.getMonth() + 1)
      await Users.update(
        {
          plan_rol: 'premium',
          reco_limite: 10,
          plan_renovacion: renovacion
        },
        { where: { email } }
      )
    }

    console.log(`✅ Pago aprobado: ${tipo} para ${email}`)
    res.sendStatus(200)
  } catch (error) {
    console.error('Error en webhook MP:', error)
    res.sendStatus(200) // siempre 200 a MP para que no reintente indefinidamente
  }
}
