// Lo único que la app todavía lee del plan semanal eliminado (users/{uid}/data/plan). Solo lectura: nada escribe ni borra
// ese documento. Sirve para dos cosas: el mínimo de la racha de las semanas que tuvieron plan (así ninguna racha vieja
// cambia) y el "Peso en la espalda baja" que se había elegido en el cuestionario, hasta que se toque en Configuración.
// Ver LOGICA_TECNICA.md, sección "Datos del plan semanal eliminado".
import { dateToLocal, getWeekStartLocal } from './dates.js'
import { addDays, mondayOf } from './weeks.js'

const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']

// ─── Caché local (plan_cache_{uid}): para que la racha no salte mientras se lee Firestore ────────────────────────
export const PLAN_CACHE_KEY = (uid) => `plan_cache_${uid}`
export function readPlanCache(uid, storage = globalThis.localStorage) {
  try { const raw = storage?.getItem(PLAN_CACHE_KEY(uid)); return raw ? JSON.parse(raw) : null } catch { return null }
}
export function writePlanCache(uid, plan, storage = globalThis.localStorage) {
  try { storage?.setItem(PLAN_CACHE_KEY(uid), JSON.stringify(plan)) } catch { /* el caché es opcional */ }
}

// ─── Mínimo de la racha ──────────────────────────────────────────────────────────────────────────────────────────
const tieneRespuestas = (plan) => !!(plan?.respuestas?.objetivo || plan?.respuestas?.objetivoPrincipal)

// Semanas con la forma de la app (mapa por lunes con `dias` en lista); cualquier otra cosa se ignora.
function semanasValidas(plan) {
  const s = plan?.semanas
  if (!s || typeof s !== 'object' || Array.isArray(s)) return {}
  return Object.fromEntries(Object.entries(s).filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v?.dias)))
}

// 'YYYY-MM-DD' de un Timestamp de Firestore, { seconds } (caché), Date o texto.
function fechaGuardada(v) {
  if (!v) return null
  if (typeof v === 'string') return /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null
  const d = typeof v.toDate === 'function' ? v.toDate() : v instanceof Date ? v : Number.isFinite(v.seconds) ? new Date(v.seconds * 1000) : null
  return d && !Number.isNaN(d.getTime()) ? dateToLocal(d) : null
}

// Día en que empezó el plan: `inicio`, o la fecha más vieja del documento (nunca después de la primera semana guardada).
function inicioDelPlan(plan) {
  if (typeof plan.inicio === 'string' && plan.inicio) return plan.inicio
  const fechas = [plan.creadoEl, plan.actualizadoEl].map(fechaGuardada).filter(Boolean).sort()
  const primera = Object.keys(semanasValidas(plan)).sort()[0] ?? null
  if (!fechas.length) return primera
  return primera && fechas[0] > addDays(primera, 6) ? primera : fechas[0]
}

const cuenta = (tipo) => !!tipo && tipo !== 'descanso' && tipo !== 'extra'

// { [lunes]: sesiones planificadas } de cada semana que tuvo plan (sin Descanso ni Extra, y desde el inicio del plan).
// Las semanas que no aparecen usan el mínimo de siempre (3): ver minimoSemana en streak.js.
export function minimosRacha(plan, actual = getWeekStartLocal()) {
  if (!tieneRespuestas(plan)) return {}
  const inicio = inicioDelPlan(plan)
  const semanas = semanasValidas(plan)
  const res = {}
  for (const [lunes, semana] of Object.entries(semanas)) {
    res[lunes] = DIAS.filter((dia, i) => {
      const d = semana.dias.find(x => x.dia === dia) ?? { fecha: addDays(lunes, i) }
      if (d.antesDelPlan || (inicio && d.fecha < inicio)) return false
      if (d.descansoSugerido) return lunes < actual && !d.descansoAplicado
      return !d.noDisponible && cuenta(semana.ediciones?.[dia] ?? d.tipo)
    }).length
  }
  // La semana en que empezó el plan, si no quedó guardada: según los días elegidos en el cuestionario.
  const primera = inicio ? mondayOf(inicio) : null
  if (primera && !(primera in res) && plan.respuestas.semana) {
    res[primera] = DIAS.filter((dia, i) => addDays(primera, i) >= inicio && cuenta(plan.respuestas.semana[dia])).length
  }
  return res
}

// ─── Peso en la espalda baja ─────────────────────────────────────────────────────────────────────────────────────
// Elegido en el cuestionario (evitar.espalda). En las respuestas de la primera versión se deducía de la lesión escrita.
export function evitabaEspalda(plan) {
  const r = plan?.respuestas
  if (!r) return false
  if (r.evitar) return r.evitar.espalda === true
  const detalle = String(r.lesiones?.detalle ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  return r.objetivo === undefined && r.lesiones?.tiene !== false && /espalda|lumbar|columna|escoliosis/.test(detalle)
}
