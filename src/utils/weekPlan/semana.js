// Semana del plan a partir de las respuestas del cuestionario: qué toca cada día y, en los días de gimnasio, qué
// sesión (piernas fuertes o suaves, plantilla y saltos). Función pura.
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
// Tipo interno (solo para repartir plantillas) de un día anterior al inicio del plan.
const FUERA_DEL_PLAN = 'fuera_del_plan'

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

// Foco de arriba de cada plantilla: dos días seguidos no deberían repetirlo.
export const FOCO = {
  [PLANTILLA_CADERA_TRACCION]: 'espalda',
  [PLANTILLA_RODILLA_EMPUJE]: 'pecho',
  [PLANTILLA_SUAVE_ESPALDA_HOMBROS]: 'espalda',
  [PLANTILLA_SUAVE_PECHO_BRAZOS]: 'pecho',
}
const esFuerte = (p) => PLANTILLAS_FUERTES.includes(p)

// Plantilla de cada día de gimnasio (índices 0..6 → plantilla).
//   tipos: los 7 tipos efectivos. desde: primera fecha que se puede elegir (hoy, o el inicio del plan si es posterior);
//   null = toda la semana. fijos: { [i]: { plantilla, hecho } } de los días que no cambian (ya pasaron o ya entrenados).
// Reglas (ver LOGICA_TECNICA.md, "Semana del plan"):
//   1. Las 2 fuertes salen de los días de gimnasio libres (desde `desde`, sin entrenar), con diasFuertes. Las fuertes
//      ya hechas (fijos con hecho) cuentan: con una hecha se elige una sola más, la más separada de esa. Los días que
//      pasaron sin entrenar no cuentan ni se eligen (conservan su plantilla si la tenían).
//   2. Las suaves se reparten para que dos días seguidos no tengan el mismo foco de arriba (FOCO); a igualdad, el
//      orden de siempre (espalda y hombros primero, alternando).
//   Con un solo día de gimnasio en la semana: rodilla/cadera según la semana del año.
export function asignarPlantillas({ tipos, lunes, desde = null, fijos = {} }) {
  const gimnasios = tipos.map((t, i) => (t === 'gimnasio' ? i : null)).filter(i => i != null)
  const res = {}
  if (!gimnasios.length) return res
  const fecha = (i) => addDays(lunes, i)
  const antesDelLargo = new Set(tipos.map((t, i) => (t === 'running_largo' ? (i + 6) % 7 : null)).filter(i => i != null))

  const hechos = gimnasios.filter(i => fijos[i]?.hecho && fijos[i]?.plantilla)
  hechos.forEach(i => { res[i] = fijos[i].plantilla })
  const libres = gimnasios.filter(i => !hechos.includes(i) && !(fijos[i] && !fijos[i].hecho) && (!desde || fecha(i) >= desde))
  const pasados = gimnasios.filter(i => !hechos.includes(i) && !libres.includes(i))

  if (gimnasios.length === 1 && libres.length === 1) {
    res[libres[0]] = weekNumber(lunes) % 2 === 0 ? PLANTILLA_CADERA_TRACCION : PLANTILLA_RODILLA_EMPUJE
    return res
  }

  // 1. Fuertes.
  const fuertesHechas = hechos.filter(i => esFuerte(res[i]))
  const faltan = Math.min(Math.max(0, 2 - fuertesHechas.length), libres.length)
  let elegidas = []
  if (faltan === 2) {
    elegidas = diasFuertes(libres, antesDelLargo)
  } else if (faltan === 1) {
    const sep = (i) => (fuertesHechas.length ? Math.min(...fuertesHechas.map(f => separacion(i, f))) : 0)
    elegidas = [[...libres].sort((a, b) => (sep(b) - sep(a)) || ((antesDelLargo.has(a) ? 1 : 0) - (antesDelLargo.has(b) ? 1 : 0)) || (a - b))[0]]
  }
  const disponibles = PLANTILLAS_FUERTES.filter(p => !fuertesHechas.some(i => res[i] === p))
  ;[...elegidas].sort((a, b) => a - b).forEach((i, n) => { res[i] = disponibles[n] ?? PLANTILLAS_FUERTES[n % 2] })

  // Los que pasaron sin entrenar conservan su plantilla; si no tenían, una suave (alternando con las demás).
  pasados.forEach(i => { if (fijos[i]?.plantilla) res[i] = fijos[i].plantilla })

  // 2. Suaves: todas las combinaciones (como mucho 2^5), la de menos días seguidos con el mismo foco.
  const suaves = [...libres.filter(i => !elegidas.includes(i)), ...pasados.filter(i => !res[i])].sort((a, b) => a - b)
  const cuentan = new Set([...hechos, ...libres]) // los que pasaron sin entrenar no se miran
  let mejor = null
  for (let mask = 0; mask < (1 << suaves.length); mask++) {
    const prueba = { ...res }
    suaves.forEach((i, k) => { prueba[i] = PLANTILLAS_SUAVES[(mask >> k) & 1] })
    let choques = 0
    for (let i = 0; i < 6; i++) {
      if (cuentan.has(i) && cuentan.has(i + 1) && FOCO[prueba[i]] === FOCO[prueba[i + 1]]) choques++
    }
    const distinto = suaves.filter((i, k) => ((mask >> k) & 1) !== k % 2).length // orden de siempre: alternando
    const clave = [choques, distinto]
    if (!mejor || clave[0] < mejor.clave[0] || (clave[0] === mejor.clave[0] && clave[1] < mejor.clave[1])) mejor = { clave, prueba }
  }
  return mejor ? mejor.prueba : res
}

// respuestas: v2 o v1 (se normalizan). lunes: 'YYYY-MM-DD'. null sin respuestas o sin semana.
// Opciones (rearmado): hoy / inicio → `desde` de asignarPlantillas; fijos: { [i]: { tipo, plantilla, hecho } } de los
// días que quedan como estaban (su tipo manda para repartir las plantillas); ediciones: { [dia]: tipo } de esta semana.
// `sesiones`: { [dia]: { plantilla, saltos } } de cada día que es gimnasio con las ediciones.
export function armarSemana(respuestas, lunes, { hoy = null, inicio = null, fijos = {}, ediciones = {} } = {}) {
  if (!respuestas) return null
  const r = normalizeRespuestas(respuestas)
  if (!r.semana) return null

  const tipos = DIAS_SEMANA.map(d => r.semana[d])
  // Días anteriores al inicio del plan (solo en su primera semana): fuera del plan, sin sesión.
  const antes = DIAS_SEMANA.map((_, i) => !!inicio && addDays(lunes, i) < inicio)
  const tiposEfectivos = tipos.map((t, i) => (antes[i] ? FUERA_DEL_PLAN : fijos[i]?.tipo ?? ediciones?.[DIAS_SEMANA[i]] ?? t))
  const hayRunning = tiposEfectivos.some(t => t === 'running' || t === 'running_largo')
  const desde = [hoy, inicio].filter(Boolean).sort().pop() ?? null
  const plantillas = asignarPlantillas({ tipos: tiposEfectivos, lunes, desde, fijos })
  let orden = 0
  const dias = DIAS_SEMANA.map((dia, i) => {
    const tipo = tipos[i]
    const d = { dia, fecha: addDays(lunes, i), tipo }
    if (antes[i]) return { ...d, antesDelPlan: true }
    if (tipo === 'clase') d.claseTipo = r.clases[dia] ?? null
    if (tipo === 'gimnasio') {
      const plantilla = plantillas[i] ?? PLANTILLAS_SUAVES[0]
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
    planificadas: tipos.filter((t, i) => !antes[i] && t !== 'descanso' && t !== 'extra').length,
    extra: DIAS_SEMANA.find((d, i) => !antes[i] && r.semana[d] === 'extra') ?? null,
    sesiones: Object.fromEntries(DIAS_SEMANA.map((dia, i) => [dia, i]).filter(([, i]) => tiposEfectivos[i] === 'gimnasio')
      .map(([dia, i]) => { const p = plantillas[i] ?? PLANTILLAS_SUAVES[0]; return [dia, { plantilla: p, saltos: p === PLANTILLA_RODILLA_EMPUJE && hayRunning }] })),
  }
}
