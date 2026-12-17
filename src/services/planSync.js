import { savePlanAnswers } from './db'
import { withTimeout } from '../utils/withTimeout'
import { planDoc, writePlanCache } from '../utils/planAnswers'

const SAVE_TIMEOUT_MS = 8000

// Sin conexión, Firestore encola la escritura en su caché persistente: pasado el tope de espera se da por guardada.
// Cualquier otro error se propaga.
export const escrituraTolerante = (p) => withTimeout(p, SAVE_TIMEOUT_MS).catch(err => { if (err?.code !== 'timeout') throw err })

// Guarda las respuestas del cuestionario (merge, solo sus campos). Devuelve el documento combinado, que también
// queda en el caché local para la tarjeta del Inicio. No genera ningún plan.
export async function guardarRespuestas({ uid, respuestas, previo = null }) {
  await escrituraTolerante(savePlanAnswers(uid, respuestas))
  const plan = { ...(previo ?? {}), ...planDoc(respuestas) }
  writePlanCache(uid, plan)
  return plan
}
