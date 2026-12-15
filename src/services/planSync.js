import { savePlanAnswers, savePlanGenerado } from './db'
import { withTimeout } from '../utils/withTimeout'
import { planDoc, normalizeRespuestas, writePlanCache } from '../utils/planAnswers'
import { generarPlan, planGeneradoDoc } from '../utils/planEngine'

const SAVE_TIMEOUT_MS = 8000

// Sin conexión, Firestore encola la escritura en su caché persistente: pasado el tope de espera se da por guardada.
// Cualquier otro error se propaga.
export const escrituraTolerante = (p) => withTimeout(p, SAVE_TIMEOUT_MS).catch(err => { if (err?.code !== 'timeout') throw err })

// Guarda las respuestas, genera el plan (si el objetivo tiene motor) y guarda el resultado. Cada escritura toca solo
// sus campos (merge). Devuelve el documento combinado (también queda en el caché local) y el resultado del motor.
export async function guardarRespuestasYGenerar({ uid, respuestas, workouts, today, previo = null }) {
  await escrituraTolerante(savePlanAnswers(uid, respuestas))
  const resultado = generarPlan({ respuestas: normalizeRespuestas(respuestas), workouts, today, previo })
  await escrituraTolerante(savePlanGenerado(uid, resultado))
  const plan = { ...(previo ?? {}), ...planDoc(respuestas), ...planGeneradoDoc(resultado) }
  writePlanCache(uid, plan)
  return { plan, resultado }
}

// Genera y guarda el plan con las respuestas ya guardadas (planes de carrera guardados antes de que existiera el
// motor). Devuelve el documento combinado.
export async function generarYGuardar({ uid, plan, workouts, today }) {
  const resultado = generarPlan({ respuestas: plan.respuestas, workouts, today, previo: plan })
  await escrituraTolerante(savePlanGenerado(uid, resultado))
  const nuevo = { ...plan, ...planGeneradoDoc(resultado) }
  writePlanCache(uid, nuevo)
  return nuevo
}
