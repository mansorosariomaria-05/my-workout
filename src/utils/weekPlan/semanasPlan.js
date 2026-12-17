// Semanas del plan guardadas en users/{uid}/data/plan (semanas y bloque): armado automático, rehacer desde hoy al
// editar el cuestionario, ediciones de un día, días hechos, versión corta y el interruptor "Con máquinas".
// Funciones PURAS (la escritura está en services/planSync.js). Ver LOGICA_TECNICA.md, sección "Mi semana".
import { exercises as CATALOG } from '../../data/exercises.js'
import { normalizeRespuestas } from '../planAnswers.js'
import { armarSemana, PLANTILLAS_FUERTES } from './semana.js'
import { armarRutinaPlan, PLANTILLAS_PLAN } from './rutinas.js'
import { DIAS_SEMANA } from './propuesta.js'
import { addDays, mondayOf } from '../weeks.js'
import { dateToLocal } from '../dates.js'
import { REAL_WORKOUT_TYPES } from '../streak.js'

export const SEMANAS_GUARDADAS = 8
export const ORIGEN_NUEVA = 'nueva'
export const ORIGEN_EDITADA = 'editada'
// Versión de las reglas de armado (2: fuertes desde hoy, suaves según el día de al lado, sin repetir ejercicios;
// 3: días anteriores al inicio del plan fuera del plan).
export const REGLAS_SEMANA = 3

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

// ─── Inicio del plan ─────────────────────────────────────────────────────────────────────────────────────────────
// Fecha local 'YYYY-MM-DD' de un valor guardado: Timestamp de Firestore (toDate), { seconds } (caché), Date o texto.
export function fechaGuardada(v) {
  if (!v) return null
  if (typeof v === 'string') return /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null
  const d = typeof v.toDate === 'function' ? v.toDate() : v instanceof Date ? v : Number.isFinite(v.seconds) ? new Date(v.seconds * 1000) : null
  return d && !Number.isNaN(d.getTime()) ? dateToLocal(d) : null
}

// Inicio del plan (data/plan.inicio). Planes viejos sin inicio: la fecha guardada más vieja del documento (creadoEl,
// actualizadoEl); si no hay, el lunes de la primera semana guardada. Nunca después del domingo de la primera semana
// guardada (si el plan ya tenía esa semana, empezó antes). null sin fechas.
export function inicioDelPlan(plan) {
  if (!plan) return null
  if (typeof plan.inicio === 'string' && plan.inicio) return plan.inicio
  const fechas = [plan.creadoEl, plan.actualizadoEl].map(fechaGuardada).filter(Boolean).sort()
  const primera = Object.keys(semanasValidas(plan)).sort()[0] ?? null
  if (!fechas.length) return primera
  return primera && fechas[0] > addDays(primera, 6) ? primera : fechas[0]
}

// ¿La fecha es anterior al inicio del plan?
export const antesDelInicio = (fecha, inicio) => !!inicio && fecha < inicio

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

// Rutina (básica y con máquinas) de una plantilla. Devuelve { rutina, bloque }. evitarIds / prohibidosIds /
// evitarPrincipales: ver armarRutinaPlan (no repetir ejercicios en la semana).
export function rutinaDelDia({
  plantilla, saltos, semanaConRunning, respuestas, lunes, neverIds, workouts, bloque, anterior,
  evitarIds = null, prohibidosIds = null, evitarPrincipales = null,
}) {
  const r = normalizeRespuestas(respuestas)
  const base = {
    plantilla, saltos, semanaConRunning, minutos: r.minutos ?? undefined, evitarEspalda: r.evitar.espalda,
    neverIds, workouts, lunes, bloque, semanaAnterior: anterior, evitarIds, prohibidosIds, evitarPrincipales,
  }
  const basica = armarRutinaPlan(base)
  if (!basica) return { rutina: null, bloque }
  const maq = armarRutinaPlan({ ...base, conMaquinas: true })
  return { rutina: rutinaGuardable(basica, maq), bloque: basica.bloque }
}

// ¿Hay algún entrenamiento registrado esa fecha?
const hayEntrenamiento = (workouts, fecha) => (workouts ?? []).some(w => w.date === fecha)

// Orden de prioridad de los principales: las fuertes primero.
const PRIORIDAD = Object.keys(PLANTILLAS_PLAN)
const idsDeRutina = (r) => [...(r?.ids ?? []), ...(r?.maquinas?.ids ?? [])]

// Arma (o rearma) la semana. Sin `guardada`, entera. Con `guardada`, los días que quedan como estaban (tipo, rutina y
// edición) son los anteriores a `hoy` y los que tienen entrenamientos registrados (o un gimnasio hecho con planDia);
// el resto se rehace con las respuestas y `ediciones` (tipos de "solo esta semana" que siguen).
//   1. Plantillas (asignarPlantillas): fuertes desde hoy (y desde `inicio`, si el plan lo tiene), contando las ya
//      hechas; suaves según el foco del día de al lado.
//   2. Principales de cada plantilla de la semana, por prioridad (fuertes primero), sin repetir los de otra.
//   3. Rutinas en orden de día: un accesorio no repite un ejercicio de otra sesión de la semana (salvo que el hueco no
//      tenga otro candidato) y nunca uno de los días de al lado.
// Devuelve { semana: { dias, rutinas, ediciones, origen, reglas }, bloque } o null sin respuestas.
export function construirSemana({
  respuestas, lunes, hoy = null, inicio = null, guardada = null, ediciones = {}, neverIds = [], workouts = [],
  bloque = null, semanaPrevia = null, origen = ORIGEN_NUEVA,
}) {
  if (!armarSemana(respuestas, lunes)) return null
  const fechas = DIAS_SEMANA.map((_, i) => addDays(lunes, i))
  const queda = DIAS_SEMANA.map((dia, i) => !!guardada && (
    (hoy && fechas[i] < hoy) || hayEntrenamiento(workouts, fechas[i]) ||
    (tipoDelDia(guardada, dia) === 'gimnasio' && diaHecho('gimnasio', fechas[i], workouts, { lunes, dia }))
  ))
  const fijos = {}
  DIAS_SEMANA.forEach((dia, i) => {
    const pasado = hoy && fechas[i] < hoy
    const entrenado = hayEntrenamiento(workouts, fechas[i])
    if (!queda[i] && !pasado && !entrenado) return
    const tipo = guardada ? tipoDelDia(guardada, dia) : undefined
    const plantilla = guardada?.rutinas?.[dia]?.plantilla ?? guardada?.dias?.find(d => d.dia === dia)?.sesion?.plantilla
    const hecho = tipo === 'gimnasio' ? diaHecho('gimnasio', fechas[i], workouts, { lunes, dia }) : entrenado
    fijos[i] = { ...(tipo ? { tipo } : {}), plantilla, hecho: !!hecho && queda[i] }
  })
  const edic = Object.fromEntries(Object.entries(ediciones ?? {}).filter(([dia]) => !queda[DIAS_SEMANA.indexOf(dia)]))
  const s = armarSemana(respuestas, lunes, { hoy, inicio, fijos, ediciones: edic })

  const rutinas = {}
  DIAS_SEMANA.forEach((dia, i) => { if (queda[i] && guardada.rutinas?.[dia]) rutinas[dia] = guardada.rutinas[dia] })
  const aArmar = DIAS_SEMANA.map((dia, i) => ({ dia, i, ses: s.sesiones[dia] })).filter(x => x.ses && !queda[x.i])
  const hayRunning = DIAS_SEMANA.some((dia, i) => esRunning(queda[i] ? tipoDelDia(guardada, dia) : (edic[dia] ?? s.dias[i].tipo)))
  let b = bloque

  // 2. Principales por plantilla (prioridad), sin repetir los de otra plantilla de la semana.
  const principalesDe = {}
  const tomados = new Set(Object.values(rutinas).flatMap(r => r.principales ?? []))
  for (const plantilla of PRIORIDAD) {
    const x = aArmar.find(d => d.ses.plantilla === plantilla)
    if (!x) continue
    const res = rutinaDelDia({
      plantilla, saltos: x.ses.saltos, semanaConRunning: hayRunning, respuestas, lunes, neverIds, workouts, bloque: b,
      anterior: null, evitarPrincipales: tomados,
    })
    b = res.bloque
    principalesDe[plantilla] = res.rutina?.principales ?? []
    principalesDe[plantilla].forEach(id => tomados.add(id))
  }

  // 3. Rutinas en orden de día.
  const idsDelDia = (i) => {
    const dia = DIAS_SEMANA[i]
    if (!dia) return []
    if (rutinas[dia]) return idsDeRutina(rutinas[dia])
    const x = aArmar.find(d => d.i === i)
    return x ? principalesDe[x.ses.plantilla] ?? [] : []
  }
  for (const { dia, i, ses } of aArmar) {
    const propios = new Set(principalesDe[ses.plantilla] ?? [])
    const evitar = new Set([...tomados, ...Object.entries(rutinas).flatMap(([d, r]) => (d === dia ? [] : idsDeRutina(r)))])
    const prohibidos = new Set([...idsDelDia(i - 1), ...idsDelDia(i + 1)])
    propios.forEach(id => { evitar.delete(id); prohibidos.delete(id) })
    const res = rutinaDelDia({
      plantilla: ses.plantilla, saltos: ses.saltos, semanaConRunning: hayRunning, respuestas, lunes, neverIds, workouts,
      bloque: b, anterior: rutinaAnterior(ses.plantilla, rutinas, semanaPrevia), evitarIds: evitar, prohibidosIds: prohibidos,
    })
    if (res.rutina) rutinas[dia] = res.rutina
    b = res.bloque
  }

  const dias = s.dias.map((d, i) => (queda[i] ? (guardada.dias.find(x => x.dia === d.dia) ?? d) : d))
  const edicionesFinales = {}
  DIAS_SEMANA.forEach((dia, i) => {
    const e = queda[i] ? guardada.ediciones?.[dia] : edic[dia]
    if (e && e !== dias[i].tipo) edicionesFinales[dia] = e
  })
  // Días anteriores al inicio del plan: fuera del plan, sin rutina ni edición.
  dias.forEach((d, i) => {
    if (!antesDelInicio(d.fecha, inicio)) return
    const { sesion, caminata, claseTipo, ...resto } = d // eslint-disable-line no-unused-vars
    dias[i] = { ...resto, antesDelPlan: true }
    delete rutinas[d.dia]
    delete edicionesFinales[d.dia]
  })
  const ordenadas = Object.fromEntries(DIAS_SEMANA.filter(d => rutinas[d]).map(d => [d, rutinas[d]]))
  return { semana: { dias, rutinas: ordenadas, ediciones: edicionesFinales, origen, reglas: REGLAS_SEMANA }, bloque: b }
}

// Semana nueva desde las respuestas (armado automático). hoy: los días anteriores sin entrenar no se toman en cuenta
// para las fuertes. semanaPrevia: la guardada de la semana anterior (si existe).
export function armarSemanaPlan({ respuestas, lunes, hoy = null, inicio = null, neverIds = [], workouts = [], bloque = null, semanaPrevia = null, origen = ORIGEN_NUEVA }) {
  return construirSemana({ respuestas, lunes, hoy, inicio, neverIds, workouts, bloque, semanaPrevia, origen })
}

// Al guardar el cuestionario ("Editar mi plan"): la semana se rehace para hoy y los días que faltan, sin las ediciones
// de esos días. Sin semana guardada, entera.
export function rehacerDesdeHoy({ guardada, respuestas, lunes, hoy, inicio = null, neverIds = [], workouts = [], bloque = null, semanaPrevia = null }) {
  return construirSemana({ respuestas, lunes, hoy, inicio, guardada, ediciones: {}, neverIds, workouts, bloque, semanaPrevia, origen: ORIGEN_EDITADA })
}

// "Cambiar este día": otro tipo solo para esta semana (ediciones; volver al tipo del plan la borra). Hoy y los días que
// faltan se rearman con las reglas (fuertes, suaves, sin repetir); los anteriores y los entrenados no cambian. El plan
// base (respuestas, tipos de `dias`) no cambia. Devuelve { semana, bloque }.
export function editarDia({ semana, dia, tipo, respuestas, lunes, hoy = null, inicio = null, neverIds = [], workouts = [], bloque = null }) {
  // Un día anterior al inicio del plan no se puede cambiar.
  if (antesDelInicio(addDays(lunes, DIAS_SEMANA.indexOf(dia)), inicio)) return { semana, bloque }
  const ediciones = { ...(semana.ediciones ?? {}) }
  ediciones[dia] = tipo
  const res = construirSemana({
    respuestas, lunes, hoy, inicio, guardada: semana, ediciones, neverIds, workouts, bloque, origen: semana.origen ?? ORIGEN_EDITADA,
  })
  return res ?? { semana: { ...semana, ediciones }, bloque }
}

// Semana guardada con reglas viejas (sin `reglas` o menor que REGLAS_SEMANA): se rearma desde hoy con las nuevas,
// conservando las ediciones de "solo esta semana". null si ya está al día.
export function actualizarReglas({ guardada, respuestas, lunes, hoy, inicio = null, neverIds = [], workouts = [], bloque = null, semanaPrevia = null }) {
  if (!guardada || (guardada.reglas ?? 1) >= REGLAS_SEMANA) return null
  return construirSemana({
    respuestas, lunes, hoy, inicio, guardada, ediciones: guardada.ediciones ?? {}, neverIds, workouts, bloque, semanaPrevia,
    origen: guardada.origen ?? ORIGEN_NUEVA,
  })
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

// Días de la semana con tipo efectivo y si están hechos. Un día anterior al inicio del plan (antesDelPlan en la semana
// guardada, o fecha < inicio) queda fuera del plan: tipo null, sin rutina, y hecho = hubo algún entrenamiento real.
export function diasDeLaSemana(semana, lunes, workouts, { inicio = null } = {}) {
  return DIAS_SEMANA.map((dia, i) => {
    const d = semana?.dias?.find(x => x.dia === dia) ?? { dia, fecha: addDays(lunes, i), tipo: 'descanso' }
    if (d.antesDelPlan || antesDelInicio(d.fecha, inicio)) {
      return {
        dia, fecha: d.fecha, tipo: null, antesDelPlan: true, editado: false, rutina: null,
        hecho: (workouts ?? []).some(w => w.date === d.fecha && REAL_WORKOUT_TYPES.includes(w.type)),
      }
    }
    const tipo = tipoDelDia(semana, dia)
    return {
      ...d, tipo, editado: !!semana?.ediciones?.[dia],
      rutina: tipo === 'gimnasio' ? (semana?.rutinas?.[dia] ?? null) : null,
      hecho: diaHecho(tipo, d.fecha, workouts, { lunes, dia }),
    }
  })
}

// Sesiones planificadas de una lista de días (sin Descanso, Extra ni días antes del inicio del plan).
export const esPlanificado = (d) => !!d.tipo && !d.antesDelPlan && d.tipo !== 'descanso' && d.tipo !== 'extra'

// Lunes de la semana del inicio (para la racha).
export const lunesDelInicio = (inicio) => (inicio ? mondayOf(inicio) : null)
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