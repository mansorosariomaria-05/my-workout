// Rutinas de gimnasio del plan semanal: los ejercicios de cada sesión (plantilla de armarSemana) en orden, con dos
// principales fijos por bloque de 6 semanas y accesorios que rotan cada semana. Función pura. Ver LOGICA_TECNICA.md, sección "Rutinas del plan: armarRutinaPlan".
import { exercises as CATALOG } from '../../data/exercises.js'
import { isStrengthExercise } from '../exerciseTipo.js'
import { isBasicEquip, excludedIds, historyScore, hardRulesOk } from '../routineGenerator.js'
import { weekNumber, pickForWeek } from '../weekRotation.js'
import { nombreSesion } from '../sessionName.js'
import { workingSetsStart } from '../progression.js'
import { addDays, daysBetween } from '../weeks.js'
import { EJERCICIOS_POR_MINUTOS } from '../correr/textos.js'
import {
  PLANTILLA_CADERA_TRACCION, PLANTILLA_RODILLA_EMPUJE, PLANTILLA_SUAVE_ESPALDA_HOMBROS, PLANTILLA_SUAVE_PECHO_BRAZOS,
} from './semana.js'

const CORE = ['core_flexion', 'core_antiextension', 'core_rotacion', 'carga']

// Huecos de cada plantilla, en orden. `principal`: los dos principales del bloque. `salto`: hueco 0 (solo con
// saltos). `muscles` (opcional): músculos preferidos del hueco; si con ellos no queda ningún candidato, se usa
// cualquier músculo del patrón.
export const PLANTILLAS_PLAN = {
  [PLANTILLA_CADERA_TRACCION]: [
    { n: 1, patterns: ['empuje_cadera'], principal: true },
    { n: 2, patterns: ['traccion_horizontal', 'traccion_vertical'], principal: true },
    { n: 3, patterns: ['zancada', 'sentadilla'] },
    { n: 4, patterns: ['empuje_vertical'] },
    { n: 5, patterns: ['bisagra', 'curl_femoral'], muscles: ['Isquios'] },
    { n: 6, patterns: ['gemelos'] },
    { n: 7, patterns: CORE },
    { n: 8, patterns: ['biceps', 'triceps', 'elevacion_lateral'] },
  ],
  [PLANTILLA_RODILLA_EMPUJE]: [
    { n: 0, patterns: ['salto'], salto: true },
    { n: 1, patterns: ['zancada', 'sentadilla'], principal: true, muscles: ['Cuádriceps'] },
    { n: 2, patterns: ['empuje_horizontal'], principal: true },
    { n: 3, patterns: ['empuje_cadera', 'bisagra'] },
    { n: 4, patterns: ['traccion_horizontal', 'deltoides_posterior'] },
    { n: 5, patterns: ['curl_femoral'] },
    { n: 6, patterns: ['gemelos'] },
    { n: 7, patterns: ['aduccion', 'abduccion', ...CORE] },
    { n: 8, patterns: ['triceps', 'biceps'] },
  ],
  // Sin pecho: tracción, hombros y bíceps; abducción de cadera (la de pecho y brazos lleva aducción).
  [PLANTILLA_SUAVE_ESPALDA_HOMBROS]: [
    { n: 1, patterns: ['traccion_vertical', 'traccion_horizontal'], principal: true },
    { n: 2, patterns: ['abduccion'] },
    { n: 3, patterns: ['empuje_vertical'], principal: true },
    { n: 4, patterns: ['gemelos'] },
    { n: 5, patterns: ['deltoides_posterior', 'biceps'] },
    { n: 6, patterns: CORE },
    { n: 7, patterns: ['elevacion_lateral'] },
    { n: 8, patterns: ['biceps'] },
  ],
  // Sin espalda: empuje, aperturas y brazos. `respaldo`: si no queda ningún ejercicio de aducción, abducción.
  [PLANTILLA_SUAVE_PECHO_BRAZOS]: [
    { n: 1, patterns: ['empuje_horizontal'], principal: true },
    { n: 2, patterns: ['aduccion'], respaldo: ['abduccion'] },
    { n: 3, patterns: ['aperturas', 'triceps'], principal: true },
    { n: 4, patterns: ['curl_femoral'] },
    { n: 5, patterns: ['biceps'] },
    { n: 6, patterns: CORE },
    { n: 7, patterns: ['triceps'] },
    { n: 8, patterns: ['elevacion_lateral'] },
  ],
}

const FUERTES = [PLANTILLA_CADERA_TRACCION, PLANTILLA_RODILLA_EMPUJE]
export const SEMANAS_BLOQUE = 6
export const SESIONES_SIN_MEJORA = 3
export const MINUTOS_POR_DEFECTO = 60
export const EJERCICIOS_CORTA = 4

// Cantidad de ejercicios (con los saltos) por minutos: 30 → 4 … 90 → 8; otro valor, el más cercano.
export function cantidadPorMinutos(minutos) {
  const m = Number(minutos) || MINUTOS_POR_DEFECTO
  const claves = Object.keys(EJERCICIOS_POR_MINUTOS).map(Number)
  const cerca = claves.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a))
  return EJERCICIOS_POR_MINUTOS[cerca]
}

// Huecos efectivos: sin el 0 si no hay saltos; en las fuertes con running, 5 y 6 intercambiados (gemelos antes).
export function huecosPlantilla(plantilla, { saltos = false, semanaConRunning = saltos } = {}) {
  const base = PLANTILLAS_PLAN[plantilla]
  if (!base) return null
  let huecos = base.filter(h => !h.salto || (saltos && plantilla === PLANTILLA_RODILLA_EMPUJE))
  if (semanaConRunning && FUERTES.includes(plantilla)) {
    const i5 = huecos.findIndex(h => h.n === 5)
    const i6 = huecos.findIndex(h => h.n === 6)
    huecos = [...huecos]
    ;[huecos[i5], huecos[i6]] = [huecos[i6], huecos[i5]]
  }
  return huecos
}

const porId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
const LEVEL_RANK = { A: 0, B: 1, C: 2, D: 3 }

// Candidatos de un hueco, ordenados por id. basico: solo "Solo básico". Fuerza salvo en el hueco de saltos
// (pliometría solo ahí); movilidad nunca.
function candidatosHueco(hueco, { excluidos, basico }) {
  const base = CATALOG.filter(e =>
    hueco.patterns.includes(e.pattern) &&
    (hueco.salto ? e.tipo === 'pliometria' : isStrengthExercise(e)) &&
    !(excluidos && excluidos.has(e.id)) &&
    (!basico || isBasicEquip(e.equip))
  )
  const conMusculo = hueco.muscles ? base.filter(e => hueco.muscles.includes(e.muscle)) : []
  return (conMusculo.length ? conMusculo : base).sort(porId)
}

// Sesiones de fuerza con ese ejercicio en [desde, hasta), de la más vieja a la más nueva.
function sesionesDe(workouts, id, desde, hasta) {
  return (workouts ?? [])
    .filter(w => w.type === 'fuerza' && w.date && (!desde || w.date >= desde) && w.date < hasta)
    .map(w => ({ w, ex: w.exercises?.find(e => e.exerciseId === id) }))
    .filter(x => x.ex)
    .sort((a, b) => (a.w.date < b.w.date ? -1 : a.w.date > b.w.date ? 1
      : String(a.w.createdAt ?? '').localeCompare(String(b.w.createdAt ?? ''))))
    .map(x => x.ex)
}

const marca = (ex) => {
  const sets = ex.sets ?? []
  const trabajo = sets.slice(workingSetsStart(sets))
  return {
    peso: Math.max(0, ...trabajo.map(s => Number(s.weight) || 0)),
    reps: trabajo.reduce((t, s) => t + (Number(s.reps) || 0), 0),
  }
}

// true si en sus últimas 3 sesiones ninguna mejoró a la anterior (ni más peso máximo en las series de trabajo ni
// más repeticiones totales). Hacen falta 4 sesiones (las 3 últimas y la anterior a ellas).
export function sinMejora(workouts, id, desde, hasta) {
  const s = sesionesDe(workouts, id, desde, hasta).map(marca)
  if (s.length < SESIONES_SIN_MEJORA + 1) return false
  const ult = s.slice(-(SESIONES_SIN_MEJORA + 1))
  for (let i = 1; i < ult.length; i++) {
    if (ult[i].peso > ult[i - 1].peso || ult[i].reps > ult[i - 1].reps) return false
  }
  return true
}

// Mejor principal para un hueco: nivel A, después B (C, D); a igualdad, más historial; después, por id.
export function elegirPrincipal(pool, workouts, refDate, evitar) {
  const opciones = pool.filter(e => !evitar.has(e.id))
  if (!opciones.length) return null
  return [...opciones].sort((a, b) =>
    (LEVEL_RANK[a.level] - LEVEL_RANK[b.level]) ||
    (historyScore(workouts, b.id, refDate) - historyScore(workouts, a.id, refDate)) ||
    porId(a, b)
  )[0]
}

const byId = (id) => CATALOG.find(e => e.id === id)

// Ver LOGICA_TECNICA.md. Devuelve { ids, principales, plantilla, nombre, bloque, huecos } o null si la plantilla
// no existe. `huecos`: { [número de hueco]: id } (lo usa semanaAnterior para no repetir el accesorio del hueco).
// Sin repetir en la semana: `evitarIds` (ejercicios de otras sesiones de la semana; un accesorio los usa solo si el
// hueco no tiene otro candidato), `prohibidosIds` (los de los días de al lado: nunca) y `evitarPrincipales` (los
// principales de otras plantillas de la semana: un principal nuevo no los repite, y uno que coincide se cambia).
export function armarRutinaPlan({
  plantilla, saltos = false, semanaConRunning = saltos, minutos = MINUTOS_POR_DEFECTO, evitarEspalda = false,
  neverIds = null, workouts = [], lunes, bloque = null, semanaAnterior = null, conMaquinas = false, corta = false,
  evitarIds = null, prohibidosIds = null, evitarPrincipales = null,
}) {
  const huecos = huecosPlantilla(plantilla, { saltos, semanaConRunning })
  if (!huecos || !lunes) return null
  const excluidos = excludedIds(neverIds, evitarEspalda)
  const refDate = addDays(lunes, -1)
  const semana = weekNumber(lunes)

  // ── Principales del bloque ──
  const inicioPlantilla = bloque?.inicios?.[plantilla] ?? bloque?.inicio ?? null
  const previos = bloque?.principales?.[plantilla] ?? []
  const vencido = !inicioPlantilla || daysBetween(inicioPlantilla, lunes) >= SEMANAS_BLOQUE * 7
  const huecosP = huecos.filter(h => h.principal)
  const principalPorHueco = new Map()
  let cambio = false
  huecosP.forEach((h, k) => {
    const pool = candidatosHueco(h, { excluidos, basico: true })
    const previo = previos[k]
    const ajenos = evitarPrincipales ?? new Set()
    const valido = previo && pool.some(e => e.id === previo) && !ajenos.has(previo)
    const mantener = valido && !vencido && !sinMejora(workouts, previo, inicioPlantilla, lunes)
    if (mantener) { principalPorHueco.set(h.n, byId(previo)); return }
    const otros = new Set([...principalPorHueco.values()].map(e => e.id))
    let nuevo = elegirPrincipal(pool, workouts, refDate, new Set([...otros, ...ajenos, ...(previo ? [previo] : [])]))
    if (!nuevo) nuevo = elegirPrincipal(pool, workouts, refDate, new Set([...otros, ...ajenos])) // solo queda el anterior
    if (!nuevo) nuevo = elegirPrincipal(pool, workouts, refDate, otros) // todos son principales de otra plantilla
    if (nuevo) principalPorHueco.set(h.n, nuevo)
    if (nuevo?.id !== previo) cambio = true
  })
  const principales = huecosP.map(h => principalPorHueco.get(h.n)?.id).filter(Boolean)

  // ── Cantidad: los primeros huecos con candidatos ──
  const objetivo = corta ? EJERCICIOS_CORTA + (huecos.some(h => h.salto) ? 1 : 0) : cantidadPorMinutos(minutos)
  const anteriores = semanaAnterior?.huecos ?? {}
  const anterioresIds = new Set(semanaAnterior && !semanaAnterior.huecos ? semanaAnterior.ids ?? [] : [])
  const usados = new Set(principales)
  const elegidos = [] // { hueco, ex }

  for (let i = 0; i < huecos.length && elegidos.length < objetivo; i++) {
    const h = huecos[i]
    if (h.principal) {
      const ex = principalPorHueco.get(h.n)
      if (ex) elegidos.push({ hueco: h, ex })
      continue
    }
    const prev = elegidos[elegidos.length - 1]?.ex
    const sig = huecos[i + 1]?.principal ? principalPorHueco.get(huecos[i + 1].n) : null
    const encaja = (e) => !usados.has(e.id) && (!prev || hardRulesOk(e, prev)) && (!sig || hardRulesOk(sig, e))
    const poolDe = (hueco) => {
      if (conMaquinas && !hueco.salto) {
        const todos = candidatosHueco(hueco, { excluidos, basico: false }).filter(encaja)
        const noBasicos = todos.filter(e => !isBasicEquip(e.equip))
        return noBasicos.length ? noBasicos : todos
      }
      return candidatosHueco(hueco, { excluidos, basico: true }).filter(encaja)
    }
    let pool = poolDe(h).filter(e => !prohibidosIds?.has(e.id))
    if (!pool.length && h.respaldo) pool = poolDe({ ...h, patterns: h.respaldo }).filter(e => !prohibidosIds?.has(e.id))
    const enSemana = pool.filter(e => !evitarIds?.has(e.id))
    if (enSemana.length) pool = enSemana // repetir de otra sesión de la semana solo si no queda otro
    const nuevos = pool.filter(e => e.id !== anteriores[h.n] && !anterioresIds.has(e.id))
    const ex = pickForWeek(nuevos.length ? nuevos : pool, semana)
    if (!ex) continue // hueco sin candidatos: se usa el siguiente
    usados.add(ex.id)
    elegidos.push({ hueco: h, ex })
  }

  const nuevoBloque = {
    ...(bloque ?? {}),
    inicio: cambio ? lunes : (bloque?.inicio ?? lunes),
    inicios: { ...(bloque?.inicios ?? {}), [plantilla]: cambio ? lunes : inicioPlantilla },
    principales: { ...(bloque?.principales ?? {}), [plantilla]: principales },
  }

  return {
    ids: elegidos.map(x => x.ex.id),
    principales,
    plantilla,
    nombre: nombreSesion(elegidos.map(x => ({ muscle: x.ex.muscle, sets: [{}, {}, {}] }))),
    bloque: nuevoBloque,
    huecos: Object.fromEntries(elegidos.map(x => [x.hueco.n, x.ex.id])),
  }
}
