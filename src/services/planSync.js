import { savePlanAnswers, savePlanSemanas } from './db'
import { withTimeout } from '../utils/withTimeout'
import { planDoc, hasSavedAnswers } from '../utils/planAnswers'
import { publicarPlan } from '../hooks/usePlan'
import { addDays } from '../utils/weeks'
import {
  semanasValidas, semanaGuardada, podarSemanas, armarSemanaPlan, rehacerDesdeHoy, editarDia,
} from '../utils/weekPlan/semanasPlan'

const SAVE_TIMEOUT_MS = 8000

// Sin conexión, Firestore encola la escritura en su caché persistente: pasado el tope de espera se da por guardada.
// Cualquier otro error se propaga.
export const escrituraTolerante = (p) => withTimeout(p, SAVE_TIMEOUT_MS).catch(err => { if (err?.code !== 'timeout') throw err })

// Guarda las respuestas del cuestionario (merge, solo sus campos). Devuelve el documento combinado, que también
// queda en el caché local y avisa a las pantallas abiertas (publicarPlan).
export async function guardarRespuestas({ uid, respuestas, previo = null }) {
  await escrituraTolerante(savePlanAnswers(uid, respuestas))
  const plan = { ...(previo ?? {}), ...planDoc(respuestas) }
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
// no la rehace. Devuelve el plan nuevo, o null si no hizo nada.
export function semanaNueva({ plan, lunes, neverIds = [], workouts = [] }) {
  if (!hasSavedAnswers(plan) || semanaGuardada(plan, lunes)) return null
  const res = armarSemanaPlan({
    respuestas: plan.respuestas, lunes, neverIds, workouts, bloque: plan.bloque ?? null,
    semanaPrevia: semanaGuardada(plan, addDays(lunes, -7)),
  })
  return res ? conSemana(plan, lunes, res.semana, res.bloque) : null
}

export async function asegurarSemana({ uid, ...args }) {
  const plan = semanaNueva(args)
  return plan ? escribirSemanas(uid, plan) : null
}

// Al guardar el cuestionario: la semana de este lunes se rehace desde hoy (rehacerDesdeHoy). plan = el documento ya con
// las respuestas nuevas.
export function semanaRehecha({ plan, lunes, hoy, neverIds = [], workouts = [] }) {
  if (!hasSavedAnswers(plan)) return null
  const guardada = semanaGuardada(plan, lunes)
  const res = armarSemanaPlan({
    respuestas: plan.respuestas, lunes, neverIds, workouts, bloque: plan.bloque ?? null,
    semanaPrevia: semanaGuardada(plan, addDays(lunes, -7)),
  })
  if (!res) return null
  return conSemana(plan, lunes, rehacerDesdeHoy({ guardada, nueva: res.semana, hoy, workouts }), res.bloque)
}

export async function rehacerSemana({ uid, ...args }) {
  const plan = semanaRehecha(args)
  return plan ? escribirSemanas(uid, plan) : null
}

// "Cambiar este día" (solo esta semana).
export function semanaConEdicion({ plan, lunes, dia, tipo, neverIds = [], workouts = [] }) {
  const semana = semanaGuardada(plan, lunes)
  if (!semana) return null
  const res = editarDia({ semana, dia, tipo, respuestas: plan.respuestas, lunes, neverIds, workouts, bloque: plan.bloque ?? null })
  return conSemana(plan, lunes, res.semana, res.bloque)
}

export async function guardarEdicionDia({ uid, ...args }) {
  const plan = semanaConEdicion(args)
  return plan ? escribirSemanas(uid, plan) : null
}
