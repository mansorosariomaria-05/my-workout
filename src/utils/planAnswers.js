// Cuestionario del plan (6 preguntas): opciones, validaciones, semana sugerida, conversión de respuestas v1,
// sincronización con el perfil y borrador local. Funciones PURAS (el borrador recibe el storage).
// Se guarda en users/{uid}/data/plan = { version: 2, respuestas, actualizadoEl }. No se genera ningún plan.
// No hay pregunta de equipamiento: las rutinas del plan se van a armar siempre con "Solo básico".
// Los ejercicios que no hace la persona van en users/{uid}/data/never (getNeverList / toggleNever), no acá.
// Ver LOGICA_TECNICA.md sección "Cuestionario del plan".
import { CLASES } from '../data/clases.js'
import { propuestaSemana, DIAS_SEMANA, CANTIDAD_DEFAULT, CANTIDAD_MAX } from './weekPlan/propuesta.js'
import { ZONAS, ZONA_KEYS, zonaLabel } from './weekPlan/musculos.js'

export const PLAN_VERSION = 2

// ─── Opciones ─────────────────────────────────────────────────────────────────────────────────────────────────
export const OBJETIVOS = [
  { key: 'grasa',       label: 'Perder grasa' },
  { key: 'fuerza',      label: 'Ganar fuerza sin dejar el cardio' },
  { key: 'musculo',     label: 'Ganar músculo' },
  { key: 'resistencia', label: 'Correr más / tener más aire' },
  { key: 'salud',       label: 'Estar saludable' },
]
export const objetivoLabel = (key) => OBJETIVOS.find(o => o.key === key)?.label ?? null

export const DIAS = [
  { key: 'lun', label: 'Lun', nombre: 'Lunes' },
  { key: 'mar', label: 'Mar', nombre: 'Martes' },
  { key: 'mie', label: 'Mié', nombre: 'Miércoles' },
  { key: 'jue', label: 'Jue', nombre: 'Jueves' },
  { key: 'vie', label: 'Vie', nombre: 'Viernes' },
  { key: 'sab', label: 'Sáb', nombre: 'Sábado' },
  { key: 'dom', label: 'Dom', nombre: 'Domingo' },
]
const DIA_KEYS = DIAS.map(d => d.key)
export const diaNombre = (key) => DIAS.find(d => d.key === key)?.nombre ?? key
// Los días quedan siempre en el orden de la semana.
export const sortDias = (dias) => DIA_KEYS.filter(k => (dias ?? []).includes(k))

// Qué hace cada día (respuestas.semana).
export const ACTIVIDADES = [
  { key: 'gimnasio',      label: 'Gimnasio' },
  { key: 'running',       label: 'Running' },
  { key: 'running_largo', label: 'Running largo' },
  { key: 'clase',         label: 'Clase' },
  { key: 'extra',         label: 'Extra' },
  { key: 'descanso',      label: 'Descanso' },
]
const ACTIVIDAD_KEYS = ACTIVIDADES.map(a => a.key)
const actividadLabel = (key) => ACTIVIDADES.find(a => a.key === key)?.label ?? key
export { CLASES }
export const CLASE_OTRA = 'Otra'
export const CLASE_TEXTO_MAX = 30

export const MINUTOS = [30, 45, 60, 75, 90]

// Cantidad de días por semana (respuestas.dias): 1 a 7. Cuentan gimnasio, running y clases.
export const CANTIDADES_DIAS = Array.from({ length: CANTIDAD_MAX }, (_, i) => i + 1)
export const esCantidadValida = (n) => Number.isInteger(n) && n >= 1 && n <= CANTIDAD_MAX
// Días que entrena una semana guardada: los que no son Descanso ni Extra (gimnasio, running y clases). null si no hay.
export function diasDeSemana(semana) {
  if (!semana) return null
  const n = DIA_KEYS.filter(d => semana[d] && !['descanso', 'extra'].includes(semana[d])).length
  return n >= 1 ? n : null
}
// respuestas.dias o, si no es válido (respuestas viejas), los días de la semana guardada; si no hay, 4.
export const diasDe = (r) => (esCantidadValida(r?.dias) ? r.dias : diasDeSemana(r?.semana) ?? CANTIDAD_DEFAULT)

// Zona prioritaria (respuestas.prioridades): hasta 2 claves de ZONAS; [] = todo el cuerpo por igual.
export const PRIORIDADES_MAX = 2
export const TODO_EL_CUERPO = 'Todo el cuerpo por igual'
export { ZONAS }
export const ZONAS_OPCIONES = ZONA_KEYS.map(key => ({ key, label: ZONAS[key].label }))
export function normalizePrioridades(lista) {
  return [...new Set(Array.isArray(lista) ? lista : [])].filter(k => ZONA_KEYS.includes(k)).slice(0, PRIORIDADES_MAX)
}
// Tocar una zona: la saca si estaba; si no, la agrega (con 2 ya elegidas no hace nada).
export function elegirZona(r, key) {
  const actual = normalizePrioridades(r?.prioridades)
  if (actual.includes(key)) return { prioridades: actual.filter(k => k !== key) }
  if (!ZONA_KEYS.includes(key) || actual.length >= PRIORIDADES_MAX) return { prioridades: actual }
  return { prioridades: [...actual, key] }
}
// "Todo el cuerpo por igual": excluyente con las zonas.
export const elegirTodoElCuerpo = () => ({ prioridades: [] })

export const AVISO_GIMNASIOS_SEGUIDOS = 'Tus piernas descansan mejor con un día en el medio'

// profile.objetivo: etiqueta del objetivo en el perfil. Hoy no la lee ningún cálculo (el descanso entre series pasó
// a depender del ejercicio, utils/superseries.js).
export const OBJETIVO_PERFIL = {
  fuerza:      'Ganar fuerza',
  musculo:     'Ganar masa muscular',
  grasa:       'Tonificar',
  resistencia: 'Mejorar resistencia',
  salud:       'Bienestar general',
}

// ─── Estado inicial ───────────────────────────────────────────────────────────────────────────────────────────
export function emptyRespuestas() {
  return { objetivo: null, dias: CANTIDAD_DEFAULT, semana: null, clases: {}, caminata: {}, minutos: null, prioridades: [], evitar: { espalda: false } }
}

// ─── Preguntas (una por pantalla) ────────────────────────────────────────────────────────────────────────────
export const STEP_TEXT = {
  objetivo: { title: '¿Qué querés lograr?', subtitle: 'Elegí una opción' },
  dias:     { title: '¿Cuántos días por semana podés entrenar?', subtitle: 'Cuentan gimnasio, running y clases' },
  semana:   { title: '¿Qué querés hacer cada día?', subtitle: 'Te sugerimos una semana: cambiá lo que quieras' },
  minutos:  { title: '¿Cuánto dura tu sesión de gimnasio?', subtitle: 'En minutos' },
  // "zona" está en TERMINOS_PROHIBIDOS (utils/correr/textos.js): en pantalla se dice "parte del cuerpo".
  prioridades: { title: '¿Querés enfocarte en alguna parte del cuerpo?', subtitle: 'Elegí hasta 2' },
  evitar:   { title: '¿Algo que quieras evitar?', subtitle: 'Opcional' },
}
const STEPS = ['objetivo', 'dias', 'semana', 'minutos', 'prioridades', 'evitar']
export const planSteps = () => STEPS

// ─── Semana sugerida ─────────────────────────────────────────────────────────────────────────────────────────
// La sugerida para el objetivo y la cantidad de días (REPARTO de propuesta.js, todos los días posibles).
export const semanaSugerida = (objetivo, dias = CANTIDAD_DEFAULT) => propuestaSemana(objetivo, dias)

const mismoMapa = (a, b) => {
  const ka = Object.keys(a ?? {}).filter(k => a[k] != null && a[k] !== false)
  const kb = Object.keys(b ?? {}).filter(k => b[k] != null && b[k] !== false)
  return ka.length === kb.length && ka.every(k => a[k] === b?.[k])
}

// ¿La semana es exactamente la sugerida para ese objetivo y esa cantidad de días (sin tocar a mano)?
export function esSemanaSugerida(r, objetivo = r?.objetivo, dias = diasDe(r)) {
  if (!r?.semana || !objetivo) return false
  const s = semanaSugerida(objetivo, dias)
  return DIA_KEYS.every(d => r.semana[d] === s.semana[d]) && mismoMapa(r.caminata, s.caminata) && mismoMapa(r.clases, {})
}

// Cambios al elegir el objetivo: si la semana no existe o todavía es la sugerida (no se tocó a mano), se vuelve a
// sugerir para el objetivo nuevo; si ya se tocó, se mantiene.
export function elegirObjetivo(r, objetivo) {
  const reSugerir = !r?.semana || esSemanaSugerida(r)
  return reSugerir ? { objetivo, ...usarSemanaSugerida({ ...r, objetivo }) } : { objetivo }
}

// Lo mismo al elegir la cantidad de días.
export function elegirDias(r, dias) {
  if (!r?.objetivo) return { dias }
  const reSugerir = !r?.semana || esSemanaSugerida(r)
  return reSugerir ? { dias, ...usarSemanaSugerida({ ...r, dias }) } : { dias }
}

// "Usar la semana sugerida": semana y caminata sugeridas, sin clases.
export function usarSemanaSugerida(r) {
  const { semana, caminata } = semanaSugerida(r?.objetivo, diasDe(r))
  return { semana, caminata, clases: {} }
}

// Cambios al elegir qué hacer un día: la clase y la caminata solo quedan en los días que corresponden.
export function elegirActividad(r, dia, actividad) {
  const clases = { ...(r?.clases ?? {}) }
  const caminata = { ...(r?.caminata ?? {}) }
  if (actividad !== 'clase') delete clases[dia]
  if (actividad !== 'gimnasio') delete caminata[dia]
  return { semana: { ...(r?.semana ?? {}), [dia]: actividad }, clases, caminata }
}

// Aviso que no bloquea: exactamente 2 días de gimnasio y seguidos (contando domingo → lunes).
export function avisoGimnasiosSeguidos(semana) {
  const g = DIA_KEYS.map((d, i) => (semana?.[d] === 'gimnasio' ? i : null)).filter(i => i != null)
  if (g.length !== 2) return null
  const [a, b] = g
  return b - a === 1 || (a === 0 && b === 6) ? AVISO_GIMNASIOS_SEGUIDOS : null
}

// ─── Validaciones ────────────────────────────────────────────────────────────────────────────────────────────
// Error de un paso (null = válido).
export function validateStep(step, r) {
  switch (step) {
    case 'objetivo':
      return OBJETIVOS.some(o => o.key === r?.objetivo) ? null : 'Elegí qué querés lograr.'
    case 'dias':
      return esCantidadValida(r?.dias) ? null : 'Elegí cuántos días podés entrenar.'
    case 'prioridades':
      return null
    case 'semana': {
      const s = r?.semana
      if (!s || DIA_KEYS.some(d => !ACTIVIDAD_KEYS.includes(s[d]))) return 'Elegí qué hacer cada día.'
      if (DIA_KEYS.every(d => s[d] === 'descanso')) return 'Elegí al menos un día que no sea Descanso.'
      const sinClase = DIA_KEYS.find(d => s[d] === 'clase' && !String(r?.clases?.[d] ?? '').trim())
      if (sinClase) return `Elegí qué clase hacés el ${diaNombre(sinClase).toLowerCase()}.`
      return null
    }
    case 'minutos':
      return MINUTOS.includes(r?.minutos) ? null : 'Elegí cuánto dura tu sesión.'
    case 'evitar':
      return null
    default:
      return null
  }
}

// Errores de todos los pasos: { paso: mensaje }. Vacío = se puede guardar.
export function validateRespuestas(r) {
  const errors = {}
  planSteps(r).forEach(step => { const e = validateStep(step, r); if (e) errors[step] = e })
  return errors
}

// ─── Conversión de respuestas v1 (sin migrar Firestore) ───────────────────────────────────────────────────────
export const OBJETIVO_V1 = {
  reducir_grasa: 'grasa',
  fuerza: 'fuerza', carrera: 'fuerza',
  masa: 'musculo',
  resistencia: 'resistencia', hiit: 'resistencia',
  salud: 'salud', movilidad: 'salud', volver: 'salud',
}
const sinTildes = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
export const mencionaEspalda = (texto) => /espalda|lumbar|columna|escoliosis/.test(sinTildes(texto))

// ¿Son respuestas del cuestionario viejo (v1)?
export const esRespuestaV1 = (r) => !!r && r.objetivo === undefined && ('objetivoPrincipal' in r || 'diasDisponibles' in r)

// Respuestas v1 → v2. Los campos viejos (equipamiento, nivel, plazo, etc.) no se leen.
export function convertirV1(v) {
  const objetivo = OBJETIVO_V1[v?.objetivoPrincipal] ?? null
  const dias = sortDias(v?.diasDisponibles)
  let semana = null
  let caminata = {}
  const clases = {}
  if (objetivo) {
    const p = dias.length ? propuestaSemana(objetivo, dias.length, dias) : propuestaSemana(objetivo)
    semana = { ...p.semana }
    caminata = { ...p.caminata }
    const larga = v?.carrera?.diaLarga
    if (DIA_KEYS.includes(larga) && semana[larga] !== 'running_largo') {
      const anterior = DIA_KEYS.find(d => semana[d] === 'running_largo')
      if (anterior) semana[anterior] = semana[larga] // se intercambian los dos días
      semana[larga] = 'running_largo'
    }
    for (const a of v?.actividadesFijas ?? []) {
      if (a?.tipo === 'clase' && DIA_KEYS.includes(a.dia) && String(a.nombre ?? '').trim()) {
        semana[a.dia] = 'clase'
        clases[a.dia] = String(a.nombre).trim().slice(0, CLASE_TEXTO_MAX)
      }
    }
    if (DIA_KEYS.some(d => semana[d] === 'running' || semana[d] === 'running_largo')) caminata = {}
    for (const d of Object.keys(caminata)) if (semana[d] !== 'gimnasio') delete caminata[d]
  }
  return {
    objetivo,
    semana,
    clases,
    caminata,
    minutos: MINUTOS.includes(v?.minutosPorSesion) ? v.minutosPorSesion : null,
    dias: diasDeSemana(semana) ?? CANTIDAD_DEFAULT,
    prioridades: [],
    evitar: { espalda: v?.lesiones?.tiene !== false && mencionaEspalda(v?.lesiones?.detalle) },
  }
}

// ─── Normalización (lo que se guarda) ────────────────────────────────────────────────────────────────────────
// Siempre las mismas claves. semana con los 7 días (lo que no es válido, Descanso); clases solo en días de clase y
// caminata solo en días de gimnasio. Las respuestas v1 se convierten primero.
export function normalizeRespuestas(entrada) {
  const r = esRespuestaV1(entrada) ? convertirV1(entrada) : (entrada ?? {})
  const objetivo = OBJETIVOS.some(o => o.key === r.objetivo) ? r.objetivo : null
  const semana = r.semana ? Object.fromEntries(DIA_KEYS.map(d => [d, ACTIVIDAD_KEYS.includes(r.semana[d]) ? r.semana[d] : 'descanso'])) : null
  const clases = {}
  const caminata = {}
  for (const d of DIA_KEYS) {
    const c = String(r.clases?.[d] ?? '').trim().slice(0, CLASE_TEXTO_MAX)
    if (semana?.[d] === 'clase' && c) clases[d] = c
    if (semana?.[d] === 'gimnasio' && r.caminata?.[d] === true) caminata[d] = true
  }
  return {
    objetivo,
    semana,
    clases,
    caminata,
    minutos: MINUTOS.includes(r.minutos) ? r.minutos : null,
    dias: diasDe({ dias: r.dias, semana }),
    prioridades: normalizePrioridades(r.prioridades),
    evitar: { espalda: r.evitar?.espalda === true },
  }
}

// Campos que escribe guardar el cuestionario en users/{uid}/data/plan (con merge; actualizadoEl lo pone db.js).
// Los campos viejos (respuestas v1, plan de carrera) quedan en Firestore sin leerse.
export const planDoc = (respuestas) => ({ version: PLAN_VERSION, respuestas: normalizeRespuestas(respuestas) })

// ¿Hay respuestas guardadas? (v2 o v1; documento del plan leído de Firestore o del caché)
export const hasSavedAnswers = (plan) => !!(plan?.respuestas?.objetivo || plan?.respuestas?.objetivoPrincipal)

// ─── Sincronización con el perfil ────────────────────────────────────────────────────────────────────────────
// Campos del perfil que escribe el cuestionario al guardar: días que no son Descanso ni Extra, y la etiqueta del
// objetivo (descanso entre series). Ya no escribe nivel, lesiones ni lesionesYes.
export function profileSyncFor(entrada) {
  const r = normalizeRespuestas(entrada)
  return {
    diasSemana: DIA_KEYS.filter(d => r.semana && !['descanso', 'extra'].includes(r.semana[d])).length,
    objetivo: OBJETIVO_PERFIL[r.objetivo] ?? 'Bienestar general',
  }
}

// Respuestas con las que arranca el asistente: las guardadas (v1 convertidas) o vacías. Con objetivo y sin semana,
// arranca con la semana sugerida.
export function initialRespuestas(saved) {
  if (!saved) return emptyRespuestas()
  const base = esRespuestaV1(saved) ? convertirV1(saved) : saved
  const r = {
    ...emptyRespuestas(),
    objetivo: base.objetivo ?? null,
    semana: base.semana ? { ...base.semana } : null,
    clases: { ...(base.clases ?? {}) },
    caminata: { ...(base.caminata ?? {}) },
    minutos: base.minutos ?? null,
    dias: diasDe(base),
    prioridades: normalizePrioridades(base.prioridades),
    evitar: { espalda: base.evitar?.espalda === true },
  }
  if (r.objetivo && !r.semana) Object.assign(r, usarSemanaSugerida(r))
  return r
}

// ─── Borrador local (plan_draft_{uid}) ───────────────────────────────────────────────────────────────────────
export const PLAN_DRAFT_KEY = (uid) => `plan_draft_${uid}`

export function readPlanDraft(uid, storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(PLAN_DRAFT_KEY(uid))
    const d = raw ? JSON.parse(raw) : null
    return d && typeof d === 'object' && d.respuestas && typeof d.step === 'string' ? d : null
  } catch { return null }
}

export function writePlanDraft(uid, { step, respuestas }, storage = globalThis.localStorage) {
  try { storage?.setItem(PLAN_DRAFT_KEY(uid), JSON.stringify({ step, respuestas, savedAt: Date.now() })); return true }
  catch { return false }
}

export function clearPlanDraft(uid, storage = globalThis.localStorage) {
  try { storage?.removeItem(PLAN_DRAFT_KEY(uid)) } catch { /* sin almacenamiento: nada que borrar */ }
}

// Caché del documento del plan para pintar la tarjeta del Inicio al instante (plan_cache_{uid}).
export const PLAN_CACHE_KEY = (uid) => `plan_cache_${uid}`
export function readPlanCache(uid, storage = globalThis.localStorage) {
  try { const raw = storage?.getItem(PLAN_CACHE_KEY(uid)); return raw ? JSON.parse(raw) : null } catch { return null }
}
export function writePlanCache(uid, plan, storage = globalThis.localStorage) {
  try { storage?.setItem(PLAN_CACHE_KEY(uid), JSON.stringify(plan)) } catch { /* el caché es opcional */ }
}

// ─── Resumen para "Revisá tus respuestas" ────────────────────────────────────────────────────────────────────
export const REVIEW_LABEL = {
  objetivo: 'Objetivo', dias: 'Días por semana', semana: 'Tu semana', minutos: 'Sesión de gimnasio', prioridades: 'Enfoque', evitar: 'Evitar',
}
export const ESPALDA_LABEL = 'Peso en la espalda baja'

// Texto corto de una respuesta (un paso) para la revisión. nunca: nombres de los ejercicios que no hace.
export function stepSummary(step, r, { nunca = [] } = {}) {
  switch (step) {
    case 'objetivo': return objetivoLabel(r?.objetivo) ?? '—'
    case 'dias': return esCantidadValida(r?.dias) ? r.dias + (r.dias === 1 ? ' día' : ' días') + ' por semana' : '—'
    case 'prioridades': {
      const z = normalizePrioridades(r?.prioridades)
      return z.length ? z.map(zonaLabel).join(' · ') : TODO_EL_CUERPO
    }
    case 'semana': return DIAS
      .filter(d => r?.semana?.[d.key] && r.semana[d.key] !== 'descanso')
      .map(d => {
        const t = r.semana[d.key]
        const clase = t === 'clase' && String(r.clases?.[d.key] ?? '').trim() ? ` (${String(r.clases[d.key]).trim()})` : ''
        const caminata = t === 'gimnasio' && r.caminata?.[d.key] ? ' + caminata' : ''
        return `${d.label}: ${actividadLabel(t)}${clase}${caminata}`
      })
      .join(' · ') || '—'
    case 'minutos': return r?.minutos ? `${r.minutos} min` : '—'
    case 'evitar': return [r?.evitar?.espalda ? ESPALDA_LABEL : null, ...nunca].filter(Boolean).join(' · ') || 'Nada'
    default: return ''
  }
}

export { DIAS_SEMANA }
