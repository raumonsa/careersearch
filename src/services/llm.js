import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const TIPO_INSTITUCION = { 1: 'Universidad', 2: 'Instituto Profesional', 3: 'Centro de Formación Técnica' }

export const generateCareerNarratives = async ({ userScores, userProfile, intereses, recommendations }) => {
  const scoresText = buildScoresText(userScores)
  const tipoInst = TIPO_INSTITUCION[userProfile.id_tipo_institucion] || 'Universidad'
  const interesesText = buildInteresesText(intereses)

  const careersText = recommendations.map((r, i) => {
    const arancel = r.valor_promedio_arancel
      ? `$${Number(r.valor_promedio_arancel).toLocaleString('es-CL')}`
      : 'no disponible'
    return `${i + 1}. **${r.carrera_recomendada}** (carrera_id: ${r.carrera_id})
   - Puntaje de corte más bajo del sistema: ${r.corte_mas_bajo ?? 'no disponible'}
   - Arancel anual promedio: ${arancel}
   - Institución con menor puntaje de corte: ${r.institucion_menor_corte}
   - Disponibilidad regional: ${r.disponibilidad_region} (${r.region_resultado_name})`
  }).join('\n\n')

  const prompt = `Eres un orientador vocacional experto en el sistema universitario chileno (proceso PAES).

## Perfil del estudiante
${scoresText}
- Tipo de institución preferida: ${tipoInst}
- Región de preferencia: región ID ${userProfile.id_region_preferencia}
${interesesText}

## Carreras recomendadas por el sistema
${careersText}

## Tu tarea
Genera un análisis MUY BREVE para CADA carrera. Exactamente 2 oraciones por carrera:
- Oración 1: qué es la carrera y su campo laboral principal en Chile
- Oración 2: evaluación honesta de acceso según puntajes del estudiante vs corte, más costo y región

IMPORTANTE: Responde ÚNICAMENTE con JSON válido, sin bloques de código ni texto adicional fuera del JSON.

{
  "narratives": [
    { "carrera_id": <número>, "narrative": "<2 oraciones en español>" }
  ]
}`

  const response = await client.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 600,
    messages: [{ role: 'user', content: prompt }]
  })

  const raw = response.content[0].text.trim()
  const jsonStr = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
  return JSON.parse(jsonStr)
}

function buildScoresText(scores) {
  if (!scores) return '- Puntajes PAES: no disponibles'
  const lines = [
    `- Matemática M1: ${scores.matematica1}`,
    `- Lenguaje: ${scores.lenguaje}`,
    `- Ranking: ${scores.ranking}`,
    `- NEM: ${scores.nem}`,
  ]
  if (scores.matematica2 > 0) lines.push(`- Matemática M2: ${scores.matematica2}`)
  if (scores.ciencias > 0) lines.push(`- Ciencias: ${scores.ciencias}`)
  if (scores.historia > 0) lines.push(`- Historia: ${scores.historia}`)
  return lines.join('\n')
}

function buildInteresesText(intereses) {
  if (!intereses) return ''
  const lines = []
  if (intereses.personales?.length) {
    lines.push(`- Intereses personales: ${intereses.personales.map(i => i.nombre_interes).join(', ')}`)
  }
  if (intereses.academicos?.length) {
    lines.push(`- Intereses académicos: ${intereses.academicos.map(i => i.nombre_interes).join(', ')}`)
  }
  return lines.join('\n')
}
