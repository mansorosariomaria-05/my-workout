import { ERROR_EXCLUSIONES, listaValida } from '../utils/exclusiones'
import { savePlanAnswers, savePlanSemanas, savePlanInicio } from './db'
import { withTimeout } from '../utils/withTimeout'
import { planDoc, hasSavedAnswers } from '../utils/planAnswers'
import { publicarPlan } from '../hooks/usePlan'
import { getTodayLocal } from '../utils/dates'
import {
  semanasValidas, semanaGuardada, podarSemanas, armarSemanaPlan, rehacerDesdeHoy, editarDia, actualizarReglas, inicioDelPlan,
} from '../utils/weekPlan/semanasPlan'

const SAVE_TIMEOUT_MS = 8000

// Sin conexión, Firestore encola la escritura en su caché persistente: pasado el tope de espera se da por guardada.
// Cualquier otro error se propaga.
export const escrituraTolerante = (p) => withTimeout(p, SAVE_TIMEOUT_MS).catch(err => { if (err?.code !== 'timeout') throw err })

// Guarda las respuestas del cuestionario (merge, solo sus campos). Devuelve el documento combinado, que también
// queda en el caché local y avisa a las pantallas abiertas (publicarPlan).
// inicio (data/plan.inicio): la primera vez que se guarda, hoy; después no cambia (si un plan viejo no lo tenía, se
// guarda el derivado con inicioDelPlan).
export function inicioAlGuardar(previo, hoy) {
  if (previo?.inicio) return null // ya está: no se toca
  return (hasSavedAnswers(previo) ? inicioDelPlan(previo) : null) ?? hoy
}

export async function guardarRespuestas({ uid, respuestas, previo = null, hoy = getTodayLocal() }) {
  const inicio = inicioAlGuardar(previo, hoy)
  await escrituraTolerante(savePlanAnswers(uid, respuestas, { inicio }))
  const plan = { ...(previo ?? {}), ...planDoc(respuestas), ...(inicio ? { inicio } : {}) }
  publicarPlan(uid, plan)
  return plan
}

// Documento con la semana `lunes` reemplazada (o agregada), solo las últimas 8 semanas, y el bloque nuevo.
export function conSemana(plan, lunes, semana, bloque) {
  const semanas = podarSemanas({ ...semanasValidas(plan), [lunes]: semana })
  return { ...(plan ?? {}), semanas, bloque: bloque ?? null }
}

async function escribirSemanas(uid, plan) {
  publicarPlan(uid, plan)
  await escrituraTolerante(savePlanSemanas(uid, { semanas: plan.semanas, bloque: plan.bloque }))
  return plan
}

// Armado automático (al abrir la app): con respuestas y sin la semana de este lunes, la arma y la guarda. Si ya existe,
// no la rehace. hoy: los días anteriores sin entrenar no cuentan para los focos. Devuelve el plan nuevo, o null.
export function semanaNueva({ plan, lunes, hoy = null, neverIds = [], workouts = [] }) {
  if (!hasSavedAnswers(plan) || semanaGuardada(plan, lunes)) return null
  const res = armarSemanaPlan({
    respuestas: plan.respuestas, lunes, hoy, inicio: inicioDelPlan(plan), neverIds, workouts, bloque: plan.bloque ?? null,
  })
  return res ? conSemana(plan, lunes, res.semana, res.bloque) : null
}

export async function asegurarSemana({ uid, ...args }) {
  if (!listaValida(args.neverIds)) throw new Error(ERROR_EXCLUSIONES)
  const plan = semanaNueva(args)
  return plan ? escribirSemanas(uid, plan) : null
}

// Semana guardada con reglas de armado viejas: se rearma desde hoy (actualizarReglas) y se guarda. null si está al día.
export function semanaConReglas({ plan, lunes, hoy, neverIds = [], workouts = [] }) {
  if (!hasSavedAnswers(plan)) return null
  const res = actualizarReglas({
    guardada: semanaGuardada(plan, lunes), respuestas: plan.respuestas, lunes, hoy, inicio: inicioDelPlan(plan),
    neverIds, workouts, bloque: plan.bloque ?? null,
  })
  return res ? conSemana(plan, lunes, res.semana, res.bloque) : null
}

export async function asegurarReglas({ uid, ...args }) {
  if (!listaValida(args.neverIds)) throw new Error(ERROR_EXCLUSIONES)
  const plan = semanaConReglas(args)
  return plan ? escribirSemanas(uid, plan) : null
}

// Al guardar el cuestionario: la semana de este lunes se rehace desde hoy (rehacerDesdeHoy). plan = el documento ya con
// las respuestas nuevas.
export function semanaRehecha({ plan, lunes, hoy, conservarEdiciones = false, neverIds = [], workouts = [] }) {
  if (!hasSavedAnswers(plan)) return null
  const res = rehacerDesdeHoy({
    conservarEdiciones,
    guardada: semanaGuardada(plan, lunes), respuestas: plan.respuestas, lunes, hoy, inicio: inicioDelPlan(plan),
    neverIds, workouts, bloque: plan.bloque ?? null,
  })
  return res ? conSemana(plan, lunes, res.semana, res.bloque) : null
}

export async function rehacerSemana({ uid, ...args }) {
  if (!listaValida(args.neverIds)) throw new Error(ERROR_EXCLUSIONES)
  const plan = semanaRehecha(args)
  return plan ? escribirSemanas(uid, plan) : null
}

// "Cambiar este día" (solo esta semana): hoy y los días que faltan se rearman con las reglas.
export function semanaConEdicion({ plan, lunes, dia, tipo, hoy = null, neverIds = [], workouts = [] }) {
  const semana = semanaGuardada(plan, lunes)
  if (!semana) return null
  const res = editarDia({
    semana, dia, tipo, respuestas: plan.respuestas, lunes, hoy, inicio: inicioDelPlan(plan), neverIds, workouts,
    bloque: plan.bloque ?? null,
  })
  return conSemana(plan, lunes, res.semana, res.bloque)
}

export async function guardarEdicionDia({ uid, ...args }) {
  if (!listaValida(args.neverIds)) throw new Error(ERROR_EXCLUSIONES)
  const plan = semanaConEdicion(args)
  return plan ? escribirSemanas(uid, plan) : null
}

// Plan viejo sin data/plan.inicio: guarda el derivado (inicioDelPlan) una vez, para que no cambie con actualizadoEl.
// Devuelve el plan con inicio, o null si no hacía falta.
export function planConInicio(plan) {
  if (!hasSavedAnswers(plan) || plan.inicio) return null
  const inicio = inicioDelPlan(plan)
  return inicio ? { ...plan, inicio } : null
}

export async function asegurarInicio({ uid, plan }) {
  const nuevo = planConInicio(plan)
  if (!nuevo) return null
  publicarPlan(uid, nuevo)
  await escrituraTolerante(savePlanInicio(uid, nuevo.inicio))
  return nuevo
}
