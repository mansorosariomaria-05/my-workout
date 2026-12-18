// Semana del plan a partir de las respuestas del cuestionario: qué toca cada día (tipo, clase, caminata). Qué trabaja
// cada día de gimnasio lo deciden los focos (focos.js, asignarFocos) en construirSemana. Función pura.
// Ver LOGICA_TECNICA.md, sección "Semana del plan: armarSemana".
import { normalizeRespuestas } from '../planAnswers.js'
import { addDays } from '../weeks.js'
import { DIAS_SEMANA } from './propuesta.js'

// respuestas: v2 o v1 (se normalizan). lunes: 'YYYY-MM-DD'. null sin respuestas o sin semana.
// inicio: los días anteriores al inicio del plan quedan fuera del plan (antesDelPlan).
export function armarSemana(respuestas, lunes, { inicio = null } = {}) {
  if (!respuestas) return null
  const r = normalizeRespuestas(respuestas)
  if (!r.semana) return null

  const tipos = DIAS_SEMANA.map(d => r.semana[d])
  const antes = DIAS_SEMANA.map((_, i) => !!inicio && addDays(lunes, i) < inicio)
  const dias = DIAS_SEMANA.map((dia, i) => {
    const tipo = tipos[i]
    const d = { dia, fecha: addDays(lunes, i), tipo }
    if (antes[i]) return { ...d, antesDelPlan: true }
    if (tipo === 'clase') d.claseTipo = r.clases[dia] ?? null
    if (tipo === 'gimnasio') d.caminata = r.caminata[dia] === true
    return d
  })

  return {
    lunes,
    dias,
    planificadas: tipos.filter((t, i) => !antes[i] && t !== 'descanso' && t !== 'extra').length,
    extra: DIAS_SEMANA.find((d, i) => !antes[i] && r.semana[d] === 'extra') ?? null,
  }
}
