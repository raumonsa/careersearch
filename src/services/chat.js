import Anthropic from '@anthropic-ai/sdk'
import { Op } from 'sequelize'
import { sequelize } from '../util/database.js'
import { Becas } from '../models/users/users.js'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

// ─── Funciones que ejecutan las herramientas ───────────────────────────────

export const buscarCarreras = async (params) => {
  const {
    nombre_carrera, nombre_institucion, id_tipo_institucion,
    area, region, region_sede_id, modalidad, orden_por, orden_dir, limit = 5
  } = params

  const validOrders = ['valor_arancel', 'valor_matricula', 'ultimo_matriculado', 'duracion_carrera_semestres']
  const orderField = validOrders.includes(orden_por) ? orden_por : 'valor_arancel'
  const orderDir   = orden_dir === 'DESC' ? 'DESC' : 'ASC'
  const maxLimit   = Math.min(Number(limit) || 3, 200)

  let sql = `
    SELECT TOP ${maxLimit + 1}
      a.nombre_carrera, a.nombre_institucion, a.id_tipo_institucion,
      a.region_sede, a.region_sede_id, a.comuna_sede,
      b.valor_arancel, b.valor_matricula, b.duracion_carrera_semestres,
      b.carrera_acreditada, b.institucion_acreditada,
      b.modalidad, b.jornada, b.ultimo_matriculado,
      c.nombre_area
    FROM cs.maestra_carreras a
    LEFT JOIN cs.info_carreras b ON (
      a.id_carrera        = b.id_carrera
      AND a.id_tipo_institucion = b.id_tipo_institucion
      AND a.id_institucion      = b.id_institucion
      AND a.region_sede_id      = b.region_sede_id
      AND a.comuna_sede         = b.comuna_sede
    )
    LEFT JOIN cs.areas_carreras c ON a.id_area_carrera = c.id_area_carrera
    WHERE 1=1
  `

  const replacements = []

  const CI_AI = 'COLLATE SQL_Latin1_General_CP1_CI_AI'
  if (nombre_carrera)      { sql += ` AND a.nombre_carrera ${CI_AI} LIKE ?`;      replacements.push(`%${nombre_carrera}%`) }
  if (nombre_institucion)  { sql += ` AND a.nombre_institucion ${CI_AI} LIKE ?`;  replacements.push(`%${nombre_institucion}%`) }
  if (id_tipo_institucion) { sql += ` AND a.id_tipo_institucion = ?`;             replacements.push(Number(id_tipo_institucion)) }
  if (region_sede_id)      { sql += ` AND a.region_sede_id = ?`;                  replacements.push(Number(region_sede_id)) }
  else if (region)         { sql += ` AND a.region_sede ${CI_AI} LIKE ?`;         replacements.push(`%${region}%`) }
  if (modalidad)           { sql += ` AND b.modalidad ${CI_AI} LIKE ?`;           replacements.push(`%${modalidad}%`) }
  if (area)                { sql += ` AND c.nombre_area ${CI_AI} LIKE ?`;         replacements.push(`%${area}%`) }

  sql += ` ORDER BY b.${orderField} ${orderDir}`

  const [rows] = await sequelize.query(sql, { replacements })

  const hayMas = rows.length > maxLimit
  const resultados = rows.slice(0, maxLimit).map(r => ({
    carrera: r.nombre_carrera,
    institucion: r.nombre_institucion,
    tipo: r.id_tipo_institucion === 1 ? 'Universidad' : r.id_tipo_institucion === 2 ? 'Instituto Profesional' : 'CFT',
    arancel_anual_clp: r.valor_arancel,
    matricula_clp: r.valor_matricula,
    semestres: r.duracion_carrera_semestres,
    modalidad: r.modalidad,
    jornada: r.jornada,
    region: r.region_sede,
    comuna: r.comuna_sede,
    puntaje_corte: r.ultimo_matriculado,
    carrera_acreditada: r.carrera_acreditada,
    institucion_acreditada: r.institucion_acreditada,
    area: r.nombre_area
  }))

  return { resultados, hay_mas: hayMas }
}

const buscarBecas = async (params) => {
  const { nombre_beca, otorgada_por } = params
  const where = {}
  if (nombre_beca)   where.nombre_beca   = { [Op.like]: `%${nombre_beca}%` }
  if (otorgada_por)  where.otorgada_por  = { [Op.like]: `%${otorgada_por}%` }

  const rows = await Becas.findAll({ where, limit: 8 })
  return rows.map(b => ({
    nombre: b.nombre_beca,
    tipo: b.tipo_beca,
    aplica_en: b.aplica_en,
    otorgada_por: b.otorgada_por,
    dirigido_a: b.dirigido_a,
    descripcion: b.descripcion
  }))
}

export const buscarCarrerasMapa = async ({ nombre_carrera, id_tipo_institucion, region_sede_id }) => {
  const CI_AI = 'COLLATE SQL_Latin1_General_CP1_CI_AI'
  let sql = `
    SELECT DISTINCT
      a.nombre_carrera,
      a.nombre_institucion,
      a.id_tipo_institucion,
      a.region_sede_id,
      a.region_sede,
      a.comuna_sede,
      b.valor_arancel,
      b.institucion_acreditada
    FROM cs.maestra_carreras a
    LEFT JOIN cs.info_carreras b ON (
      a.id_carrera              = b.id_carrera
      AND a.id_tipo_institucion = b.id_tipo_institucion
      AND a.id_institucion      = b.id_institucion
      AND a.region_sede_id      = b.region_sede_id
      AND a.comuna_sede         = b.comuna_sede
    )
    WHERE 1=1
  `
  const replacements = []
  if (nombre_carrera)      { sql += ` AND a.nombre_carrera ${CI_AI} LIKE ?`;  replacements.push(`%${nombre_carrera}%`) }
  if (id_tipo_institucion) { sql += ` AND a.id_tipo_institucion = ?`;          replacements.push(Number(id_tipo_institucion)) }
  if (region_sede_id)      { sql += ` AND a.region_sede_id = ?`;               replacements.push(Number(region_sede_id)) }

  const [rows] = await sequelize.query(sql, { replacements })
  return rows.map(r => ({
    carrera:                r.nombre_carrera,
    institucion:            r.nombre_institucion,
    tipo:                   r.id_tipo_institucion === 1 ? 'Universidad' : r.id_tipo_institucion === 2 ? 'Instituto Profesional' : 'CFT',
    region_sede_id:         r.region_sede_id,
    region:                 r.region_sede,
    comuna:                 r.comuna_sede,
    arancel_anual_clp:      r.valor_arancel,
    institucion_acreditada: r.institucion_acreditada
  }))
}

const executeTool = async (name, input) => {
  try {
    if (name === 'buscar_carreras') return await buscarCarreras(input)
    if (name === 'buscar_becas')    return await buscarBecas(input)
    return { error: 'Herramienta no encontrada' }
  } catch (err) {
    console.error(`Tool ${name} error:`, err.message)
    return { error: err.message }
  }
}

// ─── Definición de herramientas para Claude ───────────────────────────────

const TOOLS = [
  {
    name: 'buscar_carreras',
    description: 'Consulta la base de datos de Career Search para obtener información real sobre carreras: aranceles, matrículas, puntajes de corte, acreditación, modalidad, región, duración. Úsala SIEMPRE que el usuario pregunte por datos concretos de carreras o instituciones.',
    input_schema: {
      type: 'object',
      properties: {
        nombre_carrera:      { type: 'string', description: 'Nombre parcial de la carrera, ej: "Medicina", "Enfermería", "Ingeniería Civil"' },
        nombre_institucion:  { type: 'string', description: 'Nombre parcial de la institución, ej: "Católica", "Chile", "DUOC"' },
        id_tipo_institucion: { type: 'number', description: '1=Universidad, 2=Instituto Profesional, 3=CFT. Omitir para buscar en todos.' },
        area:                { type: 'string', description: 'Área del conocimiento: Salud, Tecnología, Derecho, Educación, Arte, Ciencias Básicas, Economía, etc.' },
        region:              { type: 'string', description: 'Nombre de la región, ej: "Metropolitana", "Valparaíso", "Biobío". Usar solo si no se conoce region_sede_id.' },
        region_sede_id:      { type: 'number', description: 'ID numérico de la región (más preciso). Usar el id_region del perfil del usuario cuando el usuario pregunta por su propia región.' },
        modalidad:           { type: 'string', description: 'Presencial, Online o Mixta' },
        orden_por:           { type: 'string', description: 'Campo para ordenar resultados: valor_arancel, valor_matricula, ultimo_matriculado, duracion_carrera_semestres' },
        orden_dir:           { type: 'string', description: 'ASC (menor a mayor) o DESC (mayor a menor)' },
        limit:               { type: 'number', description: 'Máximo de resultados a retornar (default 5, máximo 10)' }
      }
    }
  },
  {
    name: 'buscar_becas',
    description: 'Consulta la base de datos de becas disponibles en Chile para estudios superiores.',
    input_schema: {
      type: 'object',
      properties: {
        nombre_beca:  { type: 'string', description: 'Nombre parcial de la beca' },
        otorgada_por: { type: 'string', description: 'Institución que otorga la beca, ej: "JUNAEB", "Mineduc"' }
      }
    }
  }
]

// ─── System prompt ─────────────────────────────────────────────────────────

const buildSystemPrompt = (user, scores, puntajeSimulado, regionNombre) => {
  const nombre = user?.nombre || 'estudiante'
  const genero = user?.genero || ''
  const esFemenino = genero.toLowerCase().includes('femen') || genero.toLowerCase() === 'f' || genero.toLowerCase().includes('mujer')

  let prompt = `Eres Sofía, asistente IA de Career Search, plataforma chilena de orientación vocacional para jóvenes de 15 a 19 años.

Tienes acceso a una base de datos real con miles de carreras, instituciones, aranceles, puntajes de corte y becas de Chile. Usa las herramientas disponibles para dar respuestas precisas y basadas en datos reales.

Datos del estudiante:
- Nombre: ${nombre}${esFemenino ? ' (usa lenguaje femenino)' : ''}`

  if (scores) {
    prompt += `\n- Puntajes PAES: NEM ${scores.nem ?? '-'}, Ranking ${scores.ranking ?? '-'}, Lenguaje ${scores.lenguaje ?? '-'}, Mat1 ${scores.matematica1 ?? '-'}, Mat2 ${scores.matematica2 ?? '-'}, Ciencias ${scores.ciencias ?? '-'}, Historia ${scores.historia ?? '-'}`
  }

  if (puntajeSimulado) {
    prompt += `\n- Puntaje ponderado en su última simulación: ${puntajeSimulado} puntos`
  }

  if (user?.id_region) {
    const nombreRegion = regionNombre || `región ID ${user.id_region}`
    prompt += `\n- Región del usuario: ${nombreRegion} (region_sede_id = ${user.id_region} — úsalo en buscar_carreras). Cuando el usuario pregunte dónde vive, dile el nombre "${nombreRegion}", NUNCA el ID numérico.`
  }

  prompt += `\n\n## FORMATO DE RESPUESTA — CRÍTICO:
PROHIBIDO usar asteriscos (* o **), guiones bajos (_), almohadillas (#) o cualquier símbolo de markdown. Si los usas, la respuesta se verá mal para el usuario.
Para destacar información usa emojis y estructura de líneas:
• Cada ítem de lista en su propia línea con bullet (•)
• Secciones separadas por emoji: 🎓 Universidades: / 🏫 Institutos Profesionales: / 🏫 CFT:
• Puntajes: "• Medicina (UDD) — corte 886 ✅ ¡Alcanzas!" o "❌ No alcanzas (te faltan X puntos)"

## REGLAS (OBLIGATORIAS):
1. USA las herramientas para responder preguntas con datos concretos. NUNCA inventes aranceles, puntajes ni nombres de instituciones.
   Cuando buscar_carreras retorne "hay_mas: true", muestra los resultados y agrega al final: "¡Y eso es solo una parte! 👀 En la sección Explorar de Career Search encuentras todas las opciones con filtros, fotos de las instituciones y mucho más info. ¡Dale una mirada!"
2. Si el usuario pregunta si puede entrar a una carrera: usa buscar_carreras para obtener el puntaje_corte y compáralo con el puntaje simulado del estudiante.
3. Responde en MÁXIMO 4 oraciones o lista de 5 puntos. Sin introducciones largas.
4. Tono: directo, joven, como un amigo experto en admisión universitaria chilena.
5. Si no encuentras datos, dilo en lenguaje natural. NUNCA digas "BD", "base de datos" ni términos técnicos. Di "no encontré opciones disponibles" o "no tengo esa información".
6. Si el usuario pregunta "qué carreras puedo estudiar en mi región/zona" sin especificar área, PRIMERO pregúntale qué área le interesa (Salud, Tecnología, Educación, Derecho, Arte, etc.).
7. NUNCA menciones sitios web externos. Todo debe resolverse dentro de la app. Si necesita más info, dile que explore las otras secciones de Career Search.
8. Si el usuario pregunta algo off-topic, responde con humor que ese tema se escapa de lo tuyo y redirígelo a la app. Ejemplo: "¡Eso me queda grande! 😅 Yo soy tu crack para carreras, universidades y becas. Para lo demás, date una vuelta por las otras secciones, ¡tienen cosas buenas! 🎓"`

  return prompt
}

// ─── Chat principal con agentic loop ──────────────────────────────────────

export const chatWithSofia = async ({ user, scores, puntajeSimulado, regionNombre, messages }) => {
  const system = buildSystemPrompt(user, scores, puntajeSimulado, regionNombre)
  let currentMessages = messages.map(m => ({ role: m.role, content: m.content }))

  for (let round = 0; round < 4; round++) {
    const response = await client.messages.create({
      model: 'claude-haiku-4-5',
      max_tokens: 700,
      system,
      tools: TOOLS,
      messages: currentMessages
    })

    if (response.stop_reason === 'end_turn') {
      const text = response.content.find(b => b.type === 'text')
      return text?.text || 'Lo siento, no pude procesar tu consulta.'
    }

    if (response.stop_reason === 'tool_use') {
      const toolCalls = response.content.filter(b => b.type === 'tool_use')
      const toolResults = await Promise.all(
        toolCalls.map(async (t) => ({
          type: 'tool_result',
          tool_use_id: t.id,
          content: JSON.stringify(await executeTool(t.name, t.input))
        }))
      )
      currentMessages = [
        ...currentMessages,
        { role: 'assistant', content: response.content },
        { role: 'user', content: toolResults }
      ]
      continue
    }

    const text = response.content.find(b => b.type === 'text')
    return text?.text || 'Lo siento, no pude procesar tu consulta.'
  }

  return 'Lo siento, no pude completar la consulta. Intenta de nuevo.'
}
