// Cuestionario "Generar plan": opciones, preguntas condicionales, validaciones, sincronización con el perfil y
// borrador local. Funciones PURAS (el borrador recibe el storage).
// Se guarda en users/{uid}/data/plan = { version: 1, respuestas, actualizadoEl }. No se genera ningún plan.
// Ver LOGICA_TECNICA.md sección "Cuestionario del plan".
// La rama de carrera (objetivo "Correr una carrera" y sus preguntas) se eliminó el 17/12/2026: un objetivo
// 'carrera' guardado se lee como 'fuerza' (Ganar fuerza).
import { CLASES } from '../data/clases.js'
import { lesionesYesFor } from './lesiones.js'
import { parseNumberInput } from './basicProfile.js'

export const PLAN_VERSION = 1

// ─── Opciones ─────────────────────────────────────────────────────────────────────────────────────────────────
export const OBJETIVOS = [
  { key: 'reducir_grasa', label: 'Reducir grasa' },
  { key: 'masa',          label: 'Ganar masa muscular' },
  { key: 'fuerza',        label: 'Ganar fuerza' },
  { key: 'resistencia',   label: 'Mejorar resistencia' },
  { key: 'hiit',          label: 'Acondicionamiento / HIIT' },
  { key: 'salud',         label: 'Mantenerme saludable' },
  { key: 'movilidad',     label: 'Mejorar movilidad' },
  { key: 'volver',        label: 'Volver a entrenar después de una pausa' },
]
// Objetivo guardado → objetivo vigente: 'carrera' (ya no existe) se lee como 'fuerza'.
const objetivoVigente = (key) => (key === 'carrera' ? 'fuerza' : key)
export const objetivoLabel = (key) => OBJETIVOS.find(o => o.key === objetivoVigente(key))?.label ?? null

export const HORIZONTES = [8, 12, 16]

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

export const MINUTOS = [30, 45, 60, 75, 90]

// Organización de las sesiones de fuerza (respuestas.tipoRutina). Todavía no la usa nada: es para la asignación de
// días y ejercicios. No es el campo viejo profile.tipoRutina, que no se toca.
export const TIPOS_RUTINA = [
  { key: 'fullbody', label: 'Cuerpo completo', desc: 'Tren inferior y superior en cada sesión' },
  { key: 'split', label: 'Dividido', desc: 'Algunos días tren inferior y otros superior' },
  { key: 'indistinto', label: 'Me da igual', desc: 'El plan elige según tus días' },
]
// Precarga para quien guardó el cuestionario antes de que existiera la pregunta.
export const TIPO_RUTINA_DEFAULT = 'fullbody'

export const NIVELES = [
  { key: 'principiante', label: 'Principiante', desc: 'Menos de 6 meses entrenando fuerza de forma regular' },
  { key: 'intermedio',   label: 'Intermedio',   desc: 'De 6 meses a 2 años' },
  { key: 'avanzado',     label: 'Avanzado',     desc: 'Más de 2 años' },
]

export const EQUIPAMIENTO = [
  { key: 'gym',        label: 'Gimnasio completo' },
  { key: 'basico',     label: 'Mancuernas y bandas' },
  { key: 'sin_equipo', label: 'Sin equipamiento' },
]

export const ACTIVIDAD_TIPOS = [
  { key: 'clase',   label: 'Clase' },
  { key: 'deporte', label: 'Deporte' },
]
export { CLASES }

export const CARDIO_PREFERIDO = [
  { key: 'correr', label: 'Correr' },
  { key: 'bici',   label: 'Bici' },
  { key: 'clases', label: 'Clases' },
  { key: 'hiit',   label: 'HIIT' },
]

export const MAX_SECUNDARIOS = 2
export const ACTIVIDAD_MINUTOS_MAX = 300

// ─── Mapeo PROVISORIO de objetivo al perfil ──────────────────────────────────────────────────────────────────
// profile.objetivo es una etiqueta de OBJETIVO_PARAMS (utils/progression.js) y hoy solo decide el descanso entre
// series. Este mapeo vale hasta que exista el motor del plan.
export const OBJETIVO_PERFIL = {
  fuerza:        'Ganar fuerza',
  masa:         'Ganar masa muscular',
  reducir_grasa: 'Tonificar',
  resistencia:   'Mejorar resistencia',
  hiit:          'Mejorar resistencia',
  salud:         'Bienestar general',
  movilidad:     'Bienestar general',
  volver:        'Bienestar general',
}

// ─── Estado inicial ───────────────────────────────────────────────────────────────────────────────────────────
export function emptyRespuestas() {
  return {
    objetivoPrincipal: null,
    objetivosSecundarios: [],
    fechaObjetivo: null,
    horizonteSemanas: null,
    diasDisponibles: [],
    minutosPorSesion: null,
    tipoRutina: null,
    nivel: null,
    equipamiento: null,
    lesiones: { tiene: null, detalle: '' },
    actividadesFijas: [],
    cardioPreferido: null,
  }
}

// ¿El objetivo (principal o secundario) incluye `key`?
export const incluyeObjetivo = (r, key) => r?.objetivoPrincipal === key || (r?.objetivosSecundarios ?? []).includes(key)
export const incluyeGrasa = (r) => incluyeObjetivo(r, 'reducir_grasa')

// ─── Preguntas (una por pantalla) ────────────────────────────────────────────────────────────────────────────
export const STEP_TEXT = {
  objetivoPrincipal:    { title: '¿Cuál es tu objetivo principal?', subtitle: 'Elegí uno: es el que manda en tu plan' },
  objetivosSecundarios: { title: '¿Algún objetivo más?', subtitle: 'Opcional, hasta 2' },
  plazo:                { title: '¿Para cuándo?', subtitle: '' },
  diasDisponibles:      { title: '¿Qué días podés entrenar?', subtitle: 'Elegí al menos 2' },
  minutosPorSesion:     { title: '¿Cuánto tiempo tenés por sesión?', subtitle: 'En minutos' },
  tipoRutina:           { title: '¿Cómo te gusta organizar tus sesiones de fuerza?', subtitle: '' },
  nivel:                { title: '¿Cuánta experiencia tenés con la fuerza?', subtitle: '' },
  equipamiento:         { title: '¿Con qué equipamiento entrenás?', subtitle: '' },
  lesiones:             { title: '¿Tenés alguna lesión o limitación?', subtitle: 'Lo tenemos en cuenta al elegir ejercicios' },
  actividadesFijas:     { title: '¿Tenés actividades fijas?', subtitle: 'Opcional: clases o deportes que ya hacés en un día fijo' },
  cardioPreferido:      { title: '¿Qué cardio te gusta más?', subtitle: 'Elegí uno o más' },
}

// Pasos que corresponden a estas respuestas, en orden. cardioPreferido aparece si el principal o un secundario es
// reducir_grasa.
export function planSteps(r) {
  return [
    'objetivoPrincipal', 'objetivosSecundarios', 'plazo', 'diasDisponibles', 'minutosPorSesion', 'tipoRutina',
    'nivel', 'equipamiento', 'lesiones', 'actividadesFijas',
    ...(incluyeGrasa(r) ? ['cardioPreferido'] : []),
  ]
}

// ─── Validaciones ────────────────────────────────────────────────────────────────────────────────────────────
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const isRealDate = (s) => {
  if (!DATE_RE.test(String(s ?? ''))) return false
  const [y, m, d] = s.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
}

const numIn = (v, min, max) => {
  const n = parseNumberInput(v)
  return n != null && n >= min && n <= max
}

// Error de un paso ('' o null = válido). today: 'YYYY-MM-DD'.
export function validateStep(step, r, today) {
  const dias = r?.diasDisponibles ?? []
  switch (step) {
    case 'objetivoPrincipal':
      return OBJETIVOS.some(o => o.key === r?.objetivoPrincipal) ? null : 'Elegí tu objetivo principal.'
    case 'objetivosSecundarios': {
      const s = r?.objetivosSecundarios ?? []
      if (s.length > MAX_SECUNDARIOS) return `Elegí hasta ${MAX_SECUNDARIOS}.`
      if (new Set(s).size !== s.length) return 'No repitas objetivos.'
      if (s.includes(r?.objetivoPrincipal)) return 'El principal no puede ser también secundario.'
      if (s.some(k => !OBJETIVOS.some(o => o.key === k))) return 'Objetivo no válido.'
      return null
    }
    case 'plazo': {
      const f = r?.fechaObjetivo
      if (f) {
        if (!isRealDate(f)) return 'La fecha no es válida.'
        return f > today ? null : 'La fecha tiene que ser futura.'
      }
      return HORIZONTES.includes(r?.horizonteSemanas) ? null : 'Elegí una fecha o un horizonte sin fecha.'
    }
    case 'diasDisponibles':
      if (dias.some(d => !DIA_KEYS.includes(d))) return 'Día no válido.'
      return new Set(dias).size >= 2 ? null : 'Elegí al menos 2 días.'
    case 'minutosPorSesion':
      return MINUTOS.includes(r?.minutosPorSesion) ? null : 'Elegí cuánto tiempo tenés.'
    case 'tipoRutina':
      return TIPOS_RUTINA.some(t => t.key === r?.tipoRutina) ? null : 'Elegí cómo organizar tus sesiones de fuerza.'
    case 'nivel':
      return NIVELES.some(n => n.key === r?.nivel) ? null : 'Elegí tu nivel.'
    case 'equipamiento':
      return EQUIPAMIENTO.some(e => e.key === r?.equipamiento) ? null : 'Elegí tu equipamiento.'
    case 'lesiones': {
      const l = r?.lesiones
      if (l?.tiene !== true && l?.tiene !== false) return 'Respondé sí o no.'
      return l.tiene && !String(l.detalle ?? '').trim() ? 'Contanos cuál.' : null
    }
    case 'actividadesFijas': {
      for (const a of r?.actividadesFijas ?? []) {
        if (!dias.includes(a?.dia)) return 'Cada actividad fija tiene que estar en uno de tus días disponibles.'
        if (a.tipo === 'clase') { if (!CLASES.includes(a.nombre)) return 'Elegí el tipo de clase.' }
        else if (a.tipo === 'deporte') { if (!String(a.nombre ?? '').trim()) return 'Escribí qué deporte.' }
        else return 'Elegí clase o deporte.'
        if (a.minutos !== '' && a.minutos != null && !(Number.isInteger(parseNumberInput(a.minutos)) && numIn(a.minutos, 1, ACTIVIDAD_MINUTOS_MAX))) {
          return `Los minutos van de 1 a ${ACTIVIDAD_MINUTOS_MAX}.`
        }
      }
      return null
    }
    case 'cardioPreferido': {
      const c = r?.cardioPreferido ?? []
      if (c.some(k => !CARDIO_PREFERIDO.some(o => o.key === k))) return 'Opción no válida.'
      return c.length ? null : 'Elegí al menos uno.'
    }
    default:
      return null
  }
}

// Errores de todos los pasos que corresponden: { paso: mensaje }. Vacío = se puede guardar.
export function validateRespuestas(r, today) {
  const errors = {}
  planSteps(r).forEach(step => { const e = validateStep(step, r, today); if (e) errors[step] = e })
  return errors
}

// ─── Normalización (lo que se guarda) ────────────────────────────────────────────────────────────────────────
// Siempre devuelve TODAS las claves (las que no corresponden, en null), así el guardado con merge pisa respuestas
// viejas que ya no aplican (por ejemplo, el cardio preferido si el objetivo dejó de incluir reducir grasa).
// Los campos de la rama de carrera eliminada (carrera, aceptaRiesgo, otrasCarreras) ya no se escriben ni se leen.
const num = (v) => { const n = parseNumberInput(v); return n == null ? null : n }

export function normalizeRespuestas(r) {
  const principal = r?.objetivoPrincipal == null ? null : objetivoVigente(r.objetivoPrincipal)
  const secundarios = [...new Set(r?.objetivosSecundarios ?? [])].filter(k => k !== principal && k !== 'carrera').slice(0, MAX_SECUNDARIOS)
  const base = { ...r, objetivoPrincipal: principal, objetivosSecundarios: secundarios }
  const conFecha = !!r?.fechaObjetivo
  return {
    objetivoPrincipal: principal,
    objetivosSecundarios: secundarios,
    fechaObjetivo: conFecha ? r.fechaObjetivo : null,
    horizonteSemanas: !conFecha && HORIZONTES.includes(r?.horizonteSemanas) ? r.horizonteSemanas : null,
    diasDisponibles: sortDias(r?.diasDisponibles),
    minutosPorSesion: r?.minutosPorSesion ?? null,
    tipoRutina: TIPOS_RUTINA.some(t => t.key === r?.tipoRutina) ? r.tipoRutina : null,
    nivel: r?.nivel ?? null,
    equipamiento: r?.equipamiento ?? null,
    lesiones: r?.lesiones?.tiene === true
      ? { tiene: true, detalle: String(r.lesiones.detalle ?? '').trim() }
      : { tiene: r?.lesiones?.tiene === false ? false : null, detalle: '' },
    actividadesFijas: (r?.actividadesFijas ?? []).map(a => ({
      dia: a.dia,
      tipo: a.tipo,
      nombre: a.tipo === 'deporte' ? String(a.nombre ?? '').trim() : a.nombre,
      minutos: a.minutos === '' || a.minutos == null ? null : num(a.minutos),
    })),
    cardioPreferido: incluyeGrasa(base) ? [...new Set(r?.cardioPreferido ?? [])] : null,
  }
}

// Campos que escribe guardar el cuestionario en users/{uid}/data/plan (con merge; actualizadoEl lo pone db.js).
// Los campos viejos del plan de carrera (semanas, factibilidad, estado, motorVersion) quedan sin uso: no se tocan.
export const planDoc = (respuestas) => ({ version: PLAN_VERSION, respuestas: normalizeRespuestas(respuestas) })

// ¿Hay respuestas guardadas? (documento del plan leído de Firestore o del caché)
export const hasSavedAnswers = (plan) => !!plan?.respuestas?.objetivoPrincipal

// ─── Sincronización con el perfil ────────────────────────────────────────────────────────────────────────────
// Campos del perfil que escribe el cuestionario al guardar (una sola fuente de verdad).
export function profileSyncFor(r) {
  const lesiones = r?.lesiones?.tiene === true ? String(r.lesiones.detalle ?? '').trim() : 'Ninguna'
  return {
    diasSemana: new Set(r?.diasDisponibles ?? []).size,
    nivel: r?.nivel,
    lesiones,
    lesionesYes: lesionesYesFor(lesiones),
    objetivo: OBJETIVO_PERFIL[objetivoVigente(r?.objetivoPrincipal)] ?? 'Bienestar general',
  }
}

// Respuestas con las que arranca el asistente: las guardadas (si hay) o vacías.
// Respuestas guardadas antes de la pregunta de organización de fuerza: arranca en 'fullbody' (la persona lo puede
// cambiar; no se migra nada en Firestore). Un objetivo 'carrera' guardado arranca como 'fuerza' (Ganar fuerza) y
// los campos viejos de carrera se descartan.
export function initialRespuestas(saved) {
  const { carrera, aceptaRiesgo, otrasCarreras, ...resto } = saved ?? {} // eslint-disable-line no-unused-vars
  const r = { ...emptyRespuestas(), ...resto }
  if (r.objetivoPrincipal) r.objetivoPrincipal = objetivoVigente(r.objetivoPrincipal)
  r.objetivosSecundarios = (r.objetivosSecundarios ?? []).filter(k => k !== 'carrera' && k !== r.objetivoPrincipal)
  if (saved?.objetivoPrincipal && !TIPOS_RUTINA.some(t => t.key === saved.tipoRutina)) r.tipoRutina = TIPO_RUTINA_DEFAULT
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
  objetivoPrincipal: 'Objetivo principal', objetivosSecundarios: 'Otros objetivos', plazo: 'Plazo',
  diasDisponibles: 'Días disponibles', minutosPorSesion: 'Tiempo por sesión', tipoRutina: 'Sesiones de fuerza', nivel: 'Nivel',
  equipamiento: 'Equipamiento', lesiones: 'Lesiones', actividadesFijas: 'Actividades fijas',
  cardioPreferido: 'Cardio preferido',
}

const formatDate = (s) => (s ? s.split('-').reverse().join('/') : '')
const label = (list, key) => list.find(o => o.key === key)?.label ?? '—'

// Texto corto de una respuesta (un paso) para la revisión.
export function stepSummary(step, r) {
  switch (step) {
    case 'objetivoPrincipal': return objetivoLabel(r?.objetivoPrincipal) ?? '—'
    case 'objetivosSecundarios': return (r?.objetivosSecundarios ?? []).map(objetivoLabel).join(' · ') || 'Ninguno'
    case 'plazo': return r?.fechaObjetivo ? formatDate(r.fechaObjetivo) : r?.horizonteSemanas ? `Sin fecha · ${r.horizonteSemanas} semanas` : '—'
    case 'diasDisponibles': return sortDias(r?.diasDisponibles).map(k => DIAS.find(d => d.key === k).label).join(' · ') || '—'
    case 'minutosPorSesion': return r?.minutosPorSesion ? `${r.minutosPorSesion} min` : '—'
    case 'tipoRutina': return label(TIPOS_RUTINA, r?.tipoRutina)
    case 'nivel': return label(NIVELES, r?.nivel)
    case 'equipamiento': return label(EQUIPAMIENTO, r?.equipamiento)
    case 'lesiones': return r?.lesiones?.tiene === true ? String(r.lesiones.detalle ?? '').trim() || 'Sí' : r?.lesiones?.tiene === false ? 'No' : '—'
    case 'actividadesFijas': return (r?.actividadesFijas ?? [])
      .map(a => `${DIAS.find(d => d.key === a.dia)?.label ?? '?'}: ${String(a.nombre ?? '').trim() || '—'}${a.minutos ? ` (${a.minutos} min)` : ''}`)
      .join(' · ') || 'Ninguna'
    case 'cardioPreferido': return (r?.cardioPreferido ?? []).map(k => label(CARDIO_PREFERIDO, k)).join(' · ') || '—'
    default: return ''
  }
}
