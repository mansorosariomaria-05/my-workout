// Semanas del plan guardadas en users/{uid}/data/plan (semanas y bloque): armado automático, rehacer desde hoy al
// editar el cuestionario, ediciones de un día, días hechos, versión corta y el interruptor "Con máquinas".
// Funciones PURAS (la escritura está en services/planSync.js). Ver LOGICA_TECNICA.md, sección "Mi semana".
import { exercises as CATALOG } from '../../data/exercises.js'
import { normalizeRespuestas } from '../planAnswers.js'
import { armarSemana, PLANTILLAS_FUERTES, PLANTILLA_RODILLA_EMPUJE } from './semana.js'
import { armarRutinaPlan, PLANTILLAS_PLAN } from './rutinas.js'
import { DIAS_SEMANA } from './propuesta.js'
import { addDays } from '../weeks.js'

export const SEMANAS_GUARDADAS = 8
export const ORIGEN_NUEVA = 'nueva'
export const ORIGEN_EDITADA = 'editada'

export const TIPOS_DIA = [
  { key: 'gimnasio', label: 'Gimnasio' },
  { key: 'running', label: 'Running' },
  { key: 'running_largo', label: 'Running largo' },
  { key: 'clase', label: 'Clase' },
  { key: 'extra', label: 'Extra' },
  { key: 'descanso', label: 'Descanso' },
]
export const tipoLabel = (key) => TIPOS_DIA.find(t => t.key === key)?.label ?? key
const esRunning = (t) => t === 'running' || t === 'running_largo'

// Semanas válidas del documento: un mapa por lunes con `dias` en lista. Lo que no tiene esa forma (por ejemplo, el
// campo `semanas` del plan de carrera eliminado, que era otra cosa) se ignora.
export function semanasValidas(plan) {
  const s = plan?.semanas
  if (!s || typeof s !== 'object' || Array.isArray(s)) return {}
  return Object.fromEntries(Object.entries(s).filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v?.dias)))
}

export const semanaGuardada = (plan, lunes) => semanasValidas(plan)[lunes] ?? null

// Las `max` semanas más recientes (por lunes).
export function podarSemanas(semanas, max = SEMANAS_GUARDADAS) {
  const claves = Object.keys(semanas ?? {}).sort().slice(-max)
  return Object.fromEntries(claves.map(k => [k, semanas[k]]))
}

// Tipo efectivo de un día: la edición de esta semana o el del plan.
export const tipoDelDia = (semana, dia) => semana?.ediciones?.[dia] ?? semana?.dias?.find(d => d.dia === dia)?.tipo ?? 'descanso'

const rutinaGuardable = (r, maq) => ({
  ids: r.ids, principales: r.principales, plantilla: r.plantilla, nombre: r.nombre, huecos: r.huecos,
  maquinas: maq ? { ids: maq.ids, huecos: maq.huecos } : null,
})

// Última rutina guardada con esa plantilla, para no repetir accesorios (`semanaAnterior` de armarRutinaPlan).
function rutinaAnterior(plantilla, propias, semanaPrevia) {
  const deEstaSemana = Object.values(propias).filter(r => r.plantilla === plantilla).pop()
  if (deEstaSemana) return deEstaSemana
  return Object.values(semanaPrevia?.rutinas ?? {}).filter(r => r?.plantilla === plantilla).pop() ?? null
}

// Rutina (básica y con máquinas) de una plantilla. Devuelve { rutina, bloque }.
export function rutinaDelDia({ plantilla, saltos, semanaConRunning, respuestas, lunes, neverIds, workouts, bloque, anterior }) {
  const r = normalizeRespuestas(respuestas)
  const base = {
    plantilla, saltos, semanaConRunning, minutos: r.minutos ?? undefined, evitarEspalda: r.evitar.espalda,
    neverIds, workouts, lunes, bloque, semanaAnterior: anterior,
  }
  const basica = armarRutinaPlan(base)
  if (!basica) return { rutina: null, bloque }
  const maq = armarRutinaPlan({ ...base, conMaquinas: true })
  return { rutina: rutinaGuardable(basica, maq), bloque: basica.bloque }
}

// Semana nueva desde las respuestas: armarSemana + una rutina por día de gimnasio. semanaPrevia: la guardada de la
// semana anterior (si existe). Devuelve { semana, bloque } o null sin respuestas.
export function armarSemanaPlan({ respuestas, lunes, neverIds = [], workouts = [], bloque = null, semanaPrevia = null, origen = ORIGEN_NUEVA }) {
  const s = armarSemana(respuestas, lunes)
  if (!s) return null
  const hayRunning = s.dias.some(d => esRunning(d.tipo))
  const rutinas = {}
  let b = bloque
  for (const d of s.dias) {
    if (d.tipo !== 'gimnasio') continue
    const res = rutinaDelDia({
      plantilla: d.sesion.plantilla, saltos: d.sesion.saltos, semanaConRunning: hayRunning, respuestas, lunes,
      neverIds, workouts, bloque: b, anterior: rutinaAnterior(d.sesion.plantilla, rutinas, semanaPrevia),
    })
    if (res.rutina) rutinas[d.dia] = res.rutina
    b = res.bloque
  }
  return { semana: { dias: s.dias, rutinas, ediciones: {}, origen }, bloque: b }
}

// ¿Hay algún entrenamiento registrado esa fecha?
const hayEntrenamiento = (workouts, fecha) => (workouts ?? []).some(w => w.date === fecha)

// Al guardar el cuestionario: la semana se rehace para hoy y los días que faltan. Los días anteriores a hoy y los días
// con entrenamientos registrados quedan como estaban (tipo, rutina y edición). Sin semana guardada, es la nueva.
export function rehacerDesdeHoy({ guardada, nueva, hoy, workouts = [] }) {
  if (!guardada) return { ...nueva, origen: ORIGEN_EDITADA }
  const dias = []
  const rutinas = {}
  const ediciones = {}
  DIAS_SEMANA.forEach((dia, i) => {
    const viejo = guardada.dias.find(d => d.dia === dia) ?? nueva.dias[i]
    const queda = viejo.fecha < hoy || hayEntrenamiento(workouts, viejo.fecha)
    const fuente = queda ? guardada : nueva
    dias.push(queda ? viejo : nueva.dias[i])
    if (fuente.rutinas?.[dia]) rutinas[dia] = fuente.rutinas[dia]
    if (queda && guardada.ediciones?.[dia]) ediciones[dia] = guardada.ediciones[dia]
  })
  return { dias, rutinas, ediciones, origen: ORIGEN_EDITADA }
}

// Plantilla para un día que pasa a Gimnasio solo esta semana: la primera que no usa otro día de gimnasio de la semana
// (fuertes primero); si están todas, la primera.
export function plantillaParaEdicion(semana, dia) {
  const usadas = new Set(DIAS_SEMANA
    .filter(d => d !== dia && tipoDelDia(semana, d) === 'gimnasio')
    .map(d => semana.rutinas?.[d]?.plantilla ?? semana.dias.find(x => x.dia === d)?.sesion?.plantilla)
    .filter(Boolean))
  const todas = Object.keys(PLANTILLAS_PLAN)
  return todas.find(p => !usadas.has(p)) ?? todas[0]
}

// "Cambiar este día": otro tipo solo para esta semana (ediciones). Si pasa a Gimnasio y no tiene rutina, se arma. Volver
// al tipo del plan borra la edición. El plan base (respuestas, dias) no cambia. Devuelve { semana, bloque }.
export function editarDia({ semana, dia, tipo, respuestas, lunes, neverIds = [], workouts = [], bloque = null }) {
  const base = semana.dias.find(d => d.dia === dia)?.tipo
  const ediciones = { ...(semana.ediciones ?? {}) }
  if (tipo === base) delete ediciones[dia]
  else ediciones[dia] = tipo
  let nueva = { ...semana, ediciones }
  let b = bloque
  if (tipo === 'gimnasio' && !semana.rutinas?.[dia]) {
    const plantilla = plantillaParaEdicion(nueva, dia)
    const hayRunning = DIAS_SEMANA.some(d => esRunning(tipoDelDia(nueva, d)))
    const res = rutinaDelDia({
      plantilla, saltos: plantilla === PLANTILLA_RODILLA_EMPUJE && hayRunning, semanaConRunning: hayRunning,
      respuestas, lunes, neverIds, workouts, bloque: b, anterior: rutinaAnterior(plantilla, nueva.rutinas ?? {}, null),
    })
    if (res.rutina) nueva = { ...nueva, rutinas: { ...(nueva.rutinas ?? {}), [dia]: res.rutina } }
    b = res.bloque
  }
  return { semana: nueva, bloque: b }
}

// ─── Hechos ──────────────────────────────────────────────────────────────────────────────────────────────────────
const esRunningWorkout = (w) => w.type === 'cardio' && /^running$/i.test(String(w.activity ?? '').trim())

// ¿Está hecho el día? Gimnasio: fuerza ese día (o una sesión del plan de ese día, planDia). Running / Running largo:
// cardio de running. Clase: clase. Extra: cualquier entrenamiento. Descanso: nunca.
export function diaHecho(tipo, fecha, workouts, { lunes = null, dia = null } = {}) {
  const ese = (workouts ?? []).filter(w => w.date === fecha)
  switch (tipo) {
    case 'gimnasio':
      return ese.some(w => w.type === 'fuerza') ||
        (!!lunes && (workouts ?? []).some(w => w.type === 'fuerza' && w.planDia?.lunes === lunes && w.planDia?.dia === dia))
    case 'running':
    case 'running_largo': return ese.some(esRunningWorkout)
    case 'clase': return ese.some(w => w.type === 'clase')
    case 'extra': return ese.length > 0
    default: return false
  }
}

// Días de la semana con tipo efectivo y si están hechos.
export function diasDeLaSemana(semana, lunes, workouts) {
  return DIAS_SEMANA.map((dia, i) => {
    const d = semana?.dias?.find(x => x.dia === dia) ?? { dia, fecha: addDays(lunes, i), tipo: 'descanso' }
    const tipo = tipoDelDia(semana, dia)
    return {
      ...d, tipo, editado: !!semana?.ediciones?.[dia],
      rutina: tipo === 'gimnasio' ? (semana?.rutinas?.[dia] ?? null) : null,
      hecho: diaHecho(tipo, d.fecha, workouts, { lunes, dia }),
    }
  })
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const diaYMes = (fecha) => { const [, m, d] = fecha.split('-').map(Number); return { d, m: MESES[m - 1] } }

// "lun 15 – dom 21 dic"; si cambia el mes, "lun 29 dic – dom 4 ene".
export function rangoSemana(lunes) {
  const a = diaYMes(lunes)
  const b = diaYMes(addDays(lunes, 6))
  return a.m === b.m ? `lun ${a.d} – dom ${b.d} ${b.m}` : `lun ${a.d} ${a.m} – dom ${b.d} ${b.m}`
}

export const piernasDe =(plantilla) => (PLANTILLAS_FUERTES.includes(plantilla) ? 'fuertes' : 'suaves')

// ─── Sesión del plan en el registro ──────────────────────────────────────────────────────────────────────────────
const esSalto = (id) => CATALOG.find(e => e.id === id)?.pattern === 'salto'

// Versión corta: los dos primeros pares (4 ejercicios), más los saltos si van primero.
export function idsCortos(ids) {
  const lista = ids ?? []
  return lista.slice(0, esSalto(lista[0]) ? 5 : 4)
}

// Ids que carga una sesión del plan.
export const idsDeSesion = (rutina, { corta = false } = {}) => (corta ? idsCortos(rutina?.ids) : [...(rutina?.ids ?? [])])

// Interruptor "Con máquinas": reemplaza cada accesorio de la lista por el del mismo hueco de la otra versión (básica ↔
// con máquinas). No toca principales, saltos, ejercicios que no son de la rutina, ni los que tienen series cargadas en
// esta sesión (entry.tocado). crear(id) arma la entrada nueva (buildEntry, con la precarga de siempre).
export function aplicarMaquinas(entries, rutina, conMaquinas, crear) {
  if (!rutina?.maquinas) return entries
  const desde = conMaquinas ? rutina.huecos : rutina.maquinas.huecos
  const hacia = conMaquinas ? rutina.maquinas.huecos : rutina.huecos
  const fijos = new Set(rutina.principales ?? [])
  const huecoDe = new Map(Object.entries(desde ?? {}).map(([n, id]) => [id, n]))
  const enLista = new Set(entries.map(e => e.exerciseId))
  return entries.map(e => {
    const n = huecoDe.get(e.exerciseId)
    if (n == null || fijos.has(e.exerciseId) || esSalto(e.exerciseId) || e.tocado) return e
    const nuevo = hacia?.[n]
    if (!nuevo || nuevo === e.exerciseId || enLista.has(nuevo)) return e
    const entrada = crear(nuevo)
    if (!entrada) return e
    enLista.delete(e.exerciseId); enLista.add(nuevo)
    return entrada
  })
}

// Interruptor "Versión corta": rearma la lista en el orden de la rutina con los dos primeros pares (corta) o completa.
// Cada posición de la rutina usa la entrada que ya está (el ejercicio, su par con máquinas o el que lo reemplazó con
// "Cambiar"); las que faltan se crean (con la versión con máquinas si el interruptor está prendido). Al acortar, las
// posiciones que sobran se quitan salvo que tengan series cargadas en esta sesión (tocado). Los ejercicios agregados
// que no son de la rutina quedan al final.
export function aplicarCorta(entries, rutina, { corta, conMaquinas = false }, crear) {
  const ids = rutina?.ids ?? []
  if (!ids.length) return entries
  const otra = new Map()
  if (rutina.maquinas) {
    Object.entries(rutina.huecos ?? {}).forEach(([n, id]) => {
      const m = rutina.maquinas.huecos?.[n]
      if (m && m !== id) { otra.set(id, m); otra.set(m, id) }
    })
  }
  const fijos = new Set(rutina.principales ?? [])
  const corte = corta ? idsCortos(ids).length : ids.length
  const usadas = new Set()
  const salida = []
  ids.forEach((id, p) => {
    const alt = otra.get(id)
    const e = entries.find(x => !usadas.has(x) &&
      [x.exerciseId, x.originalExerciseId].some(v => v && (v === id || v === alt)))
    if (e) usadas.add(e)
    if (p < corte) {
      if (e) { salida.push(e); return }
      const usarMaq = conMaquinas && alt && !fijos.has(id) && !esSalto(id)
      const nueva = (usarMaq ? crear(alt) : null) ?? crear(id)
      if (nueva) salida.push(nueva)
    } else if (e?.tocado) {
      salida.push(e)
    }
  })
  entries.forEach(x => { if (!usadas.has(x)) salida.push(x) })
  return salida
}

// Campo planDia del entrenamiento guardado (solo sesiones del plan): { planDia: { lunes, dia } } o {}. El "Gimnasio corto"
// de un día Extra (planSesion.extra) usa la rutina de otro día pero no lo marca hecho.
export const planDiaDe = (detail) => (detail?.planSesion?.lunes && detail?.planSesion?.dia && !detail.planSesion.extra
  ? { planDia: { lunes: detail.planSesion.lunes, dia: detail.planSesion.dia } }
  : {})