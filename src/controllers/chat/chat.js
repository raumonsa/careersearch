import { Users, PuntajesUsuario, Simulaciones, Location } from '../../models/users/users.js'
import { chatWithSofia, buscarCarreras, buscarCarrerasMapa } from '../../services/chat.js'
import HttpStatusCode from '../../util/http-status-code.js'

export const sendMessage = async (req, res) => {
  const { email, messages } = req.body

  if (!email || !Array.isArray(messages) || messages.length === 0) {
    return res.status(HttpStatusCode.BAD_REQUEST).json({ success: false, message: 'email y messages son requeridos' })
  }

  try {
    const user = await Users.findOne({ where: { email } })
    if (!user) return res.status(HttpStatusCode.NOT_FOUND).json({ success: false, message: 'Usuario no encontrado' })

    const usados = user.chat_mensajes_usados ?? 0
    const limite = user.chat_limite ?? (user.plan_rol === 'premium' ? 30 : 3)

    if (usados >= limite) {
      const esPremium = user.plan_rol === 'premium'
      return res.status(402).json({
        success: false,
        premium_limit: esPremium,
        renovacion: esPremium ? user.plan_renovacion : null,
        message: esPremium
          ? 'Límite mensual alcanzado'
          : 'Límite de mensajes gratuitos alcanzado',
        chat_mensajes_usados: usados,
        chat_limite: limite
      })
    }

    // Obtener scores PAES, última simulación y nombre de región en paralelo
    const [scores, ultimaSim, regionRow] = await Promise.all([
      PuntajesUsuario.findOne({ where: { id_usuario: user.id_usuario } }),
      Simulaciones.findOne({
        where: { id_usuario: user.id_usuario },
        order: [['fecha_simulacion', 'DESC']],
        attributes: ['puntaje']
      }),
      user.id_region
        ? Location.findOne({ where: { id_region: user.id_region }, attributes: ['nombre_region'] })
        : Promise.resolve(null)
    ])

    const reply = await chatWithSofia({
      user,
      scores,
      puntajeSimulado: ultimaSim?.puntaje ?? null,
      regionNombre: regionRow?.nombre_region ?? null,
      messages
    })

    await Users.update({ chat_mensajes_usados: usados + 1 }, { where: { email } })

    return res.json({
      success: true,
      reply,
      chat_mensajes_usados: usados + 1,
      chat_limite: limite
    })
  } catch (error) {
    console.error('Error chat Sofía:', error)
    return res.status(HttpStatusCode.INTERNAL_SERVER_ERROR).json({ success: false, message: 'Error al procesar el mensaje' })
  }
}

export const getMapData = async (req, res) => {
  try {
    const { nombre_carrera, region_sede_id, id_tipo_institucion } = req.query
    const resultados = await buscarCarrerasMapa({ nombre_carrera, region_sede_id, id_tipo_institucion })
    res.json({ success: true, resultados })
  } catch (error) {
    console.error('Error mapa:', error)
    res.status(500).json({ success: false, message: 'Error al obtener datos del mapa' })
  }
}

export const getChatStatus = async (req, res) => {
  const { email } = req.params
  try {
    const user = await Users.findOne({ where: { email }, attributes: ['chat_mensajes_usados', 'chat_limite', 'plan_rol', 'id_region'] })
    if (!user) return res.status(404).json({ success: false })

    const usados = user.chat_mensajes_usados ?? 0
    const limite = user.chat_limite ?? (user.plan_rol === 'premium' ? 30 : 3)

    const regionRow = user.id_region
      ? await Location.findOne({ where: { id_region: user.id_region }, attributes: ['nombre_region'] })
      : null

    return res.json({
      success: true,
      data: {
        chat_mensajes_usados: usados,
        chat_limite: limite,
        disponibles: limite - usados,
        nombre_region: regionRow?.nombre_region ?? null
      }
    })
  } catch (error) {
    return res.status(500).json({ success: false })
  }
}
