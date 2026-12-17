// Semana del plan a partir de las respuestas del cuestionario: qué toca cada día y, en los días de gimnasio, qué
// sesión (piernas fuertes o suaves, plantilla y saltos). Función pura; todavía no la usa ninguna pantalla.
// Ver LOGICA_TECNICA.md, sección "Semana del plan: armarSemana".
import { normalizeRespuestas } from '../planAnswers.js'
import { addDays } from '../weeks.js'
import { weekNumber } from '../weekRotation.js'
import { DIAS_SEMANA } from './propuesta.js'

// Plantillas de las sesiones de gimnasio (las usa el paso que arma los ejercicios).
export const PLANTILLA_CADERA_TRACCION = 'cadera_traccion'
export const PLANTILLA_RODILLA_EMPUJE = 'rodilla_empuje'
export const PLANTILLA_SUAVE_ESPALDA_HOMBROS = 'suave_espalda_hombros'
export const PLANTILLA_SUAVE_PECHO_BRAZOS = 'suave_pecho_brazos'
export const PLANTILLAS_FUERTES = [PLANTILLA_CADERA_TRACCION, PLANTILLA_RODILLA_EMPUJE]
export const PLANTILLAS_SUAVES = [PLANTILLA_SUAVE_ESPALDA_HOMBROS, PLANTILLA_SUAVE_PECHO_BRAZOS]

// Separación entre dos días (índices 0..6), contando de domingo a lunes.
const separacion = (a, b) => { const d = Math.abs(b - a); return Math.min(d, 7 - d) }

// Los 2 días de piernas fuertes (índices) entre los de gimnasio: mayor separación; a igualdad, ninguno el día antes de
// un running largo; después el par más temprano. Con 2 días, los dos (aunque sean seguidos).
export function diasFuertes(gimnasios, antesDelLargo = new Set()) {
  if (gimnasios.length <= 2) return [...gimnasios]
  const pares = []
  for (let i = 0; i < gimnasios.length; i++) {
    for (let j = i + 1; j < gimnasios.length; j++) pares.push([gimnasios[i], gimnasios[j]])
  }
  const clave = ([a, b]) => [-separacion(a, b), antesDelLargo.has(a) || antesDelLargo.has(b) ? 1 : 0, a, b]
  pares.sort((p, q) => {
    const x = clave(p)
    const y = clave(q)
    for (let k = 0; k < x.length; k++) if (x[k] !== y[k]) return x[k] - y[k]
    return 0
  })
  return pares[0]
}

// respuestas: v2 o v1 (se normalizan). lunes: 'YYYY-MM-DD'. null sin respuestas o sin semana.
export function armarSemana(respuestas, lunes) {
  if (!respuestas) return null
  const r = normalizeRespuestas(respuestas)
  if (!r.semana) return null

  const tipos = DIAS_SEMANA.map(d => r.semana[d])
  const gimnasios = tipos.map((t, i) => (t === 'gimnasio' ? i : null)).filter(i => i != null)
  const hayRunning = tipos.some(t => t === 'running' || t === 'running_largo')
  const antesDelLargo = new Set(tipos.map((t, i) => (t === 'running_largo' ? (i + 6) % 7 : null)).filter(i => i != null))

  // Plantilla de cada día de gimnasio.
  const plantillas = {}
  if (gimnasios.length === 1) {
    plantillas[gimnasios[0]] = weekNumber(lunes) % 2 === 0 ? PLANTILLA_CADERA_TRACCION : PLANTILLA_RODILLA_EMPUJE
  } else {
    const fuertes = diasFuertes(gimnasios, antesDelLargo).sort((a, b) => a - b)
    fuertes.forEach((i, n) => { plantillas[i] = PLANTILLAS_FUERTES[n] })
    gimnasios.filter(i => !fuertes.includes(i)).forEach((i, n) => { plantillas[i] = PLANTILLAS_SUAVES[n % PLANTILLAS_SUAVES.length] })
  }

  let orden = 0
  const dias = DIAS_SEMANA.map((dia, i) => {
    const tipo = tipos[i]
    const d = { dia, fecha: addDays(lunes, i), tipo }
    if (tipo === 'clase') d.claseTipo = r.clases[dia] ?? null
    if (tipo === 'gimnasio') {
      const plantilla = plantillas[i]
      d.caminata = r.caminata[dia] === true
      d.sesion = {
        orden: ++orden,
        piernas: PLANTILLAS_FUERTES.includes(plantilla) ? 'fuertes' : 'suaves',
        plantilla,
        saltos: plantilla === PLANTILLA_RODILLA_EMPUJE && hayRunning,
      }
    }
    return d
  })

  return {
    lunes,
    dias,
    planificadas: tipos.filter(t => t !== 'descanso' && t !== 'extra').length,
    extra: DIAS_SEMANA.find(d => r.semana[d] === 'extra') ?? null,
  }
}
