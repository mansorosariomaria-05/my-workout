// Respuesta a la pregunta "Semana sin entrenar", de a una por vez: un toque repetido nunca responde dos semanas.
// Sin React, para poder probarlo.
import { withTimeout } from './withTimeout.js'

// Bloqueo mínimo desde el toque (el guardado puede ser instantáneo) y mientras aparece la semana siguiente.
export const ANSWER_MIN_LOCK_MS = 500
export const ANSWER_SETTLE_MS = 300
// updateProfile solo se resuelve cuando el servidor confirma. Pasado este tiempo (o sin conexión) se sigue:
// la escritura ya quedó en el caché persistente de Firestore y se envía sola.
export const ANSWER_SAVE_TIMEOUT_MS = 4000

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms))
const browserOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine)

// save(week, motivo) → promesa del guardado.
// onChange(state): { week, status: 'saving' | 'settling' | 'error' } mientras hay una respuesta en curso, o null.
// answer() devuelve false si se ignoró el toque (hay otra respuesta en curso) o si el guardado falló.
export function createWeekAnswerer({ save, onChange, isOnline = browserOnline }) {
  let busy = false // síncrono: dos toques en el mismo instante ya encuentran el bloqueo

  return async function answer(week, motivo) {
    if (busy) return false
    busy = true
    onChange({ week, status: 'saving' })
    try {
      const saving = save(week, motivo)
      let confirmed
      if (isOnline()) {
        confirmed = withTimeout(saving, ANSWER_SAVE_TIMEOUT_MS).catch(error => { if (error?.code !== 'timeout') throw error })
      } else {
        Promise.resolve(saving).catch(error => console.warn('No se pudo guardar la respuesta:', error))
      }
      await Promise.all([confirmed, delay(ANSWER_MIN_LOCK_MS)])
    } catch (error) {
      console.warn('No se pudo guardar la respuesta:', error)
      busy = false
      onChange({ week, status: 'error' }) // misma semana, para reintentar
      return false
    }
    onChange({ week, status: 'settling' })
    await delay(ANSWER_SETTLE_MS)
    busy = false
    onChange(null)
    return true
  }
}
