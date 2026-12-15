// Cuestionario "Generar plan": opciones, preguntas condicionales, validaciones, precarga desde el historial de
// Running, sincronización con el perfil y borrador local. Funciones PURAS (el borrador recibe el storage).
// Se guarda en users/{uid}/data/plan = { version: 1, estado: 'respuestas', respuestas, actualizadoEl }.
// En este paso NO se genera ningún plan. Ver LOGICA_TECNICA.md sección "Cuestionario del plan".
import { CLASES } from '../data/clases.js'
import { lesionesYesFor } from './lesiones.js'
import { parseNumberInput } from './basicProfile.js'
import { addDays, mondayOf } from './weeks.js'

export const PLAN_VERSION = 1

// ─── Opciones ─────────────────────────────────────────────────────────────────────────────────────────────────
export const OBJETIVOS = [
  { key: 'carrera',       label: 'Correr una carrera' },
  { key: 'reducir_grasa', label: 'Reducir grasa' },
  { key: 'masa',          label: 'Ganar masa muscular' },
  { key: 'fuerza',        label: 'Ganar fuerza' },
  { key: 'resistencia',   label: 'Mejorar resistencia' },
  { key: 'hiit',          label: 'Acondicionamiento / HIIT' },
  { key: 'salud',         label: 'Mantenerme saludable' },
  { key: 'movilidad',     label: 'Mejorar movilidad' },
  { key: 'volver',        label: 'Volver a entrenar después de una pausa' },
]
export const objetivoLabel = (key) => OBJETIVOS.find(o => o.key === key)?.label ?? null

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

export const DISTANCIAS_CARRERA = ['5K', '10K', '21K', '42K']
export const DISTANCIAS_RECIENTE = ['5K', '10K', '21K']

export const CARDIO_PREFERIDO = [
  { key: 'correr', label: 'Correr' },
  { key: 'bici',   label: 'Bici' },
  { key: 'clases', label: 'Clases' },
  { key: 'hiit',   label: 'HIIT' },
]

// Otras carreras antes de la principal (respuestas.otrasCarreras): [{ id, fecha, distanciaKm, nombre }].
export const OTRAS_CARRERAS_MAX = 6
export const OTRA_CARRERA_KM_MIN = 3
export const OTRA_CARRERA_KM_MAX = 42
export const OTRA_CARRERA_SEMANAS_ANTES = 3
export const DISTANCIAS_OTRA = [{ key: '5K', km: 5 }, { key: '10K', km: 10 }, { key: '21K', km: 21.1 }]
export const DISTANCIA_PRINCIPAL_KM = { '5K': 5, '10K': 10, '21K': 21.1, '42K': 42.2 }
// Nombre corto de una distancia en km: 10 → '10K', 21,1 → '21K', 42,2 → '42K', 7,5 → '7,5K'.
export function kmCarreraLabel(km) {
  const n = Number(km)
  if (!Number.isFinite(n)) return ''
  if (n >= 21 && n <= 21.2) return '21K'
  if (n >= 42 && n <= 42.2) return '42K'
  return `${String(Math.round(n * 10) / 10).replace('.', ',')}K`
}
export const nuevoIdCarrera = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export const KM_SEMANA_MAX = 200
export const LARGA_MAX = 50
export const MAX_SECUNDARIOS = 2
export const ACTIVIDAD_MINUTOS_MAX = 300

// ─── Mapeo PROVISORIO de objetivo al perfil ──────────────────────────────────────────────────────────────────
// profile.objetivo es una etiqueta de OBJETIVO_PARAMS (utils/progression.js) y hoy solo decide el descanso entre
// series. Este mapeo vale hasta que exista el motor del plan.
export const OBJETIVO_PERFIL = {
  fuerza:        'Ganar fuerza',
  carrera:       'Ganar fuerza',
  masa:          'Ganar masa muscular',
  reducir_grasa: 'Tonificar',
  resistencia:   'Mejorar resistencia',
  hiit:          'Mejorar resistencia',
  salud:         'Bienestar general',
  movilidad:     'Bienestar general',
  volver:        'Bienestar general',
}

// ─── Estado inicial ───────────────────────────────────────────────────────────────────────────────────────────
export function emptyCarrera(baseline = null) {
  return {
    distancia: null, meta: null, tiempoObjetivo: null,
    kmSemanaActual: baseline?.kmSemanaActual ?? null,
    largaActualKm: baseline?.largaActualKm ?? null,
    yaCorrio21k: null, tiempoReciente: null, diaLarga: null,
  }
}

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
    carrera: null,
    cardioPreferido: null,
    aceptaRiesgo: false,
    otrasCarreras: [],
  }
}

// ¿El objetivo (principal o secundario) incluye `key`?
export const incluyeObjetivo = (r, key) => r?.objetivoPrincipal === key || (r?.objetivosSecundarios ?? []).includes(key)
export const incluyeCarrera = (r) => incluyeObjetivo(r, 'carrera')
export const incluyeGrasa = (r) => incluyeObjetivo(r, 'reducir_grasa')

// Nota cuando combinan carrera con masa o fuerza (en cualquier orden).
export const COMBINACION_NOTA = 'Tu objetivo principal manda; el secundario se suma sin competir con él.'
export function mostrarNotaCombinacion(r) {
  return incluyeCarrera(r) && (incluyeObjetivo(r, 'masa') || incluyeObjetivo(r, 'fuerza'))
}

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
  carreraObjetivo:      { title: 'Tu carrera', subtitle: 'Distancia y meta' },
  carreraVolumen:       { title: '¿Cuánto venís corriendo?', subtitle: 'Si tenés carreras registradas, lo calculamos con el último mes. Podés corregirlo.' },
  carreraExperiencia:   { title: 'Tu experiencia corriendo', subtitle: '' },
  diaLarga:             { title: '¿Qué día hacés la salida larga?', subtitle: 'Uno de tus días disponibles' },
  cardioPreferido:      { title: '¿Qué cardio te gusta más?', subtitle: 'Elegí uno o más' },
  otrasCarreras:        { title: '¿Tenés otras carreras antes?', subtitle: 'Opcional: carreras más cortas antes de la principal. El plan se acomoda solo.' },
}

// Pasos que corresponden a estas respuestas, en orden. Los de carrera aparecen si el principal o un secundario es
// carrera; cardioPreferido, si alguno es reducir_grasa.
export function planSteps(r) {
  return [
    'objetivoPrincipal', 'objetivosSecundarios', 'plazo', 'diasDisponibles', 'minutosPorSesion', 'tipoRutina',
    'nivel', 'equipamiento', 'lesiones', 'actividadesFijas',
    ...(incluyeCarrera(r) ? ['carreraObjetivo', 'carreraVolumen', 'carreraExperiencia', 'diaLarga'] : []),
    ...(r?.objetivoPrincipal === 'carrera' ? ['otrasCarreras'] : []),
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

// 'h:mm:ss' → segundos (> 0), o null si no es válido.
export function hmsToSeconds(str) {
  const m = /^(\d{1,2}):([0-5]\d):([0-5]\d)$/.exec(String(str ?? '').trim())
  if (!m) return null
  const secs = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])
  return secs > 0 ? secs : null
}
// (h, m, s) de los inputs → 'h:mm:ss', o null si están todos vacíos.
export function partsToHms(h, mi, s) {
  if ([h, mi, s].every(v => v === '' || v == null)) return null
  const n = (v) => Math.max(0, Math.floor(Number(v) || 0))
  return `${n(h)}:${String(Math.min(59, n(mi))).padStart(2, '0')}:${String(Math.min(59, n(s))).padStart(2, '0')}`
}
export function hmsToParts(str) {
  const m = /^(\d{1,2}):(\d{2}):(\d{2})$/.exec(String(str ?? ''))
  return m ? { h: String(Number(m[1])), m: String(Number(m[2])), s: String(Number(m[3])) } : { h: '', m: '', s: '' }
}

const numIn = (v, min, max) => {
  const n = parseNumberInput(v)
  return n != null && n >= min && n <= max
}

// Carreras que todavía no pasaron (fecha > hoy). Las de hoy o antes quedan como historia: no se validan.
export const carrerasProximas = (lista, today) => (lista ?? []).filter(c => typeof c?.fecha === 'string' && c.fecha > today)

// Error de una carrera intermedia (o null). otras: la lista completa (se ignora la misma carrera, por id).
export function validarOtraCarrera(c, r, today, otras = []) {
  if (!isRealDate(c?.fecha)) return 'Elegí la fecha de la carrera.'
  if (c.fecha <= today) return 'La fecha tiene que ser futura.'
  if (r?.fechaObjetivo && c.fecha > addDays(r.fechaObjetivo, -7 * OTRA_CARRERA_SEMANAS_ANTES)) return 'Tiene que ser al menos 3 semanas antes de tu carrera principal.'
  const km = parseNumberInput(c.distanciaKm)
  if (km == null || km < OTRA_CARRERA_KM_MIN || km > OTRA_CARRERA_KM_MAX) return `La distancia va de ${OTRA_CARRERA_KM_MIN} a ${OTRA_CARRERA_KM_MAX} km.`
  const principal = DISTANCIA_PRINCIPAL_KM[r?.carrera?.distancia]
  if (principal && km >= principal) return 'Tiene que ser más corta que tu carrera principal.'
  const resto = carrerasProximas(otras, today).filter(o => o.id !== c.id)
  if (resto.some(o => mondayOf(o.fecha) === mondayOf(c.fecha))) return 'Ya tenés otra carrera esa semana.'
  if (resto.length >= OTRAS_CARRERAS_MAX) return `Podés cargar hasta ${OTRAS_CARRERAS_MAX} carreras.`
  return null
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
      if (r?.objetivoPrincipal === 'carrera') {
        if (!f) return 'Elegí la fecha de la carrera.'
        if (!isRealDate(f)) return 'La fecha no es válida.'
        return f > today ? null : 'La fecha de la carrera tiene que ser futura.'
      }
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
    case 'carreraObjetivo': {
      const c = r?.carrera
      if (!DISTANCIAS_CARRERA.includes(c?.distancia)) return 'Elegí la distancia.'
      if (c.meta === 'terminar') return null
      if (c.meta === 'tiempo') return hmsToSeconds(c.tiempoObjetivo) ? null : 'Escribí el tiempo objetivo (h:mm:ss).'
      return 'Elegí tu meta.'
    }
    case 'carreraVolumen': {
      const c = r?.carrera
      if (!numIn(c?.kmSemanaActual, 0, KM_SEMANA_MAX)) return `Los km por semana van de 0 a ${KM_SEMANA_MAX}.`
      if (!numIn(c?.largaActualKm, 0, LARGA_MAX)) return `La salida más larga va de 0 a ${LARGA_MAX} km.`
      return null
    }
    case 'carreraExperiencia': {
      const c = r?.carrera
      if (c?.yaCorrio21k !== true && c?.yaCorrio21k !== false) return '¿Ya corriste 21K? Respondé sí o no.'
      const t = c.tiempoReciente
      if (t) {
        if (!DISTANCIAS_RECIENTE.includes(t.distancia)) return 'Elegí la distancia de tu tiempo reciente.'
        if (!hmsToSeconds(t.tiempo)) return 'Escribí tu tiempo reciente (h:mm:ss).'
      }
      return null
    }
    case 'diaLarga':
      return dias.includes(r?.carrera?.diaLarga) ? null : 'Elegí uno de tus días disponibles.'
    case 'otrasCarreras': {
      const lista = r?.otrasCarreras ?? []
      for (const c of carrerasProximas(lista, today)) { const e = validarOtraCarrera(c, r, today, lista); if (e) return e }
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
// viejas que ya no aplican (por ejemplo, los datos de carrera si el objetivo dejó de incluirla).
const num = (v) => { const n = parseNumberInput(v); return n == null ? null : n }

export function normalizeOtrasCarreras(lista) {
  return (lista ?? [])
    .filter(c => isRealDate(c?.fecha) && num(c.distanciaKm) != null)
    .map(c => ({ id: String(c.id ?? `${c.fecha}-${num(c.distanciaKm)}`), fecha: c.fecha, distanciaKm: num(c.distanciaKm), nombre: String(c.nombre ?? '').trim() || null }))
    .sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0))
}

export function normalizeRespuestas(r) {
  const principal = r?.objetivoPrincipal ?? null
  const secundarios = [...new Set(r?.objetivosSecundarios ?? [])].filter(k => k !== principal).slice(0, MAX_SECUNDARIOS)
  const base = { ...r, objetivoPrincipal: principal, objetivosSecundarios: secundarios }
  const conFecha = !!r?.fechaObjetivo
  const c = r?.carrera ?? {}
  const t = c.tiempoReciente
  return {
    objetivoPrincipal: principal,
    objetivosSecundarios: secundarios,
    fechaObjetivo: conFecha ? r.fechaObjetivo : null,
    horizonteSemanas: !conFecha && principal !== 'carrera' && HORIZONTES.includes(r?.horizonteSemanas) ? r.horizonteSemanas : null,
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
    carrera: incluyeCarrera(base) ? {
      distancia: c.distancia ?? null,
      meta: c.meta ?? null,
      tiempoObjetivo: c.meta === 'tiempo' ? (c.tiempoObjetivo ?? null) : null,
      kmSemanaActual: num(c.kmSemanaActual),
      largaActualKm: num(c.largaActualKm),
      yaCorrio21k: typeof c.yaCorrio21k === 'boolean' ? c.yaCorrio21k : null,
      tiempoReciente: t ? { distancia: t.distancia ?? null, tiempo: t.tiempo ?? null } : null,
      diaLarga: c.diaLarga ?? null,
    } : null,
    cardioPreferido: incluyeGrasa(base) ? [...new Set(r?.cardioPreferido ?? [])] : null,
    // "Seguir igual" con plazo insuficiente (pantalla de plazo del plan de carrera).
    aceptaRiesgo: principal === 'carrera' && r?.aceptaRiesgo === true,
    otrasCarreras: principal === 'carrera' ? normalizeOtrasCarreras(r?.otrasCarreras) : [],
  }
}

// Campos que escribe guardar el cuestionario en users/{uid}/data/plan (con merge; actualizadoEl lo pone db.js).
// No incluye estado, semanas ni factibilidad: guardar respuestas nunca borra el plan generado (planEngine).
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
    objetivo: OBJETIVO_PERFIL[r?.objetivoPrincipal] ?? 'Bienestar general',
  }
}

// ─── Precarga desde el historial de Running ──────────────────────────────────────────────────────────────────
export const BASELINE_DAYS = 30

const isRun = (w) => w?.type === 'cardio' && typeof w.activity === 'string' && w.activity.trim().toLowerCase() === 'running'

// Km por semana (promedio de los últimos 30 días: total × 7 / 30) y la salida más larga de ese período, con un
// decimal. Cuentan los Running con distancia > 0 con fecha entre hoy−29 y hoy. Sin carreras → null.
export function runningBaseline(workouts, today) {
  const from = addDays(today, -(BASELINE_DAYS - 1))
  const kms = (workouts ?? [])
    .filter(w => isRun(w) && w.date >= from && w.date <= today)
    .map(w => Number(w.distancia))
    .filter(k => Number.isFinite(k) && k > 0)
  if (!kms.length) return null
  const round1 = (n) => Math.round(n * 10) / 10
  return {
    kmSemanaActual: Math.min(KM_SEMANA_MAX, round1(kms.reduce((a, b) => a + b, 0) * 7 / BASELINE_DAYS)),
    largaActualKm: Math.min(LARGA_MAX, round1(Math.max(...kms))),
  }
}

// Respuestas con las que arranca el asistente: las guardadas (si hay) o vacías. Si la carrera no tiene km cargados,
// se completan con el historial (la persona puede corregirlos).
// Respuestas guardadas antes de la pregunta de organización de fuerza: arranca en 'fullbody' (la persona lo puede
// cambiar; no se migra nada en Firestore).
export function initialRespuestas(saved, baseline = null) {
  const r = { ...emptyRespuestas(), ...(saved ?? {}) }
  if (saved?.objetivoPrincipal && !TIPOS_RUTINA.some(t => t.key === saved.tipoRutina)) r.tipoRutina = TIPO_RUTINA_DEFAULT
  if (r.carrera) {
    r.carrera = {
      ...emptyCarrera(), ...r.carrera,
      kmSemanaActual: r.carrera.kmSemanaActual ?? baseline?.kmSemanaActual ?? null,
      largaActualKm: r.carrera.largaActualKm ?? baseline?.largaActualKm ?? null,
    }
  }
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
  carreraObjetivo: 'Carrera', carreraVolumen: 'Volumen actual', carreraExperiencia: 'Experiencia',
  diaLarga: 'Salida larga', cardioPreferido: 'Cardio preferido', otrasCarreras: 'Otras carreras',
}

// "Carrera del barrio · 10K · 07/03/2027"
export const otraCarreraTexto = (c) => [String(c?.nombre ?? '').trim() || null, kmCarreraLabel(parseNumberInput(c?.distanciaKm)), formatDate(c?.fecha)].filter(Boolean).join(' · ')

const formatDate = (s) => (s ? s.split('-').reverse().join('/') : '')
const kmText = (v) => { const n = parseNumberInput(v); return n == null ? '—' : `${String(n).replace('.', ',')} km` }
const label = (list, key) => list.find(o => o.key === key)?.label ?? '—'

// Texto corto de una respuesta (un paso) para la revisión.
export function stepSummary(step, r) {
  const c = r?.carrera ?? {}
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
    case 'carreraObjetivo': return [c.distancia ?? '—', c.meta === 'terminar' ? 'terminarla' : c.meta === 'tiempo' ? `en ${c.tiempoObjetivo ?? '—'}` : '—'].join(' · ')
    case 'carreraVolumen': return `${kmText(c.kmSemanaActual)}/semana · larga ${kmText(c.largaActualKm)}`
    case 'carreraExperiencia': return [
      c.yaCorrio21k === true ? 'Ya corrió 21K' : c.yaCorrio21k === false ? 'Todavía no corrió 21K' : '—',
      c.tiempoReciente ? `${c.tiempoReciente.distancia ?? '—'} en ${c.tiempoReciente.tiempo ?? '—'}` : null,
    ].filter(Boolean).join(' · ')
    case 'diaLarga': return c.diaLarga ? diaNombre(c.diaLarga) : '—'
    case 'cardioPreferido': return (r?.cardioPreferido ?? []).map(k => label(CARDIO_PREFERIDO, k)).join(' · ') || '—'
    case 'otrasCarreras': return normalizeOtrasCarreras(r?.otrasCarreras).map(otraCarreraTexto).join(' · ') || 'Ninguna'
    default: return ''
  }
}
