// Modelo muscular del plan: zonas del cuestionario, grupos (mayores/menores, abajo/arriba), patrones de piernas, tipo
// de trabajo de arriba y el resumen de una sesión. Funciones puras. Lo usa el auditor de reglas del entrenador
// (auditor.js). Ver LOGICA_TECNICA.md, "Reglas del entrenador y auditor".
import { exercises } from '../../data/exercises.js'
import { EXERCISE_METADATA } from '../../data/exerciseMetadata.js'
import { trabajaSuCategoria } from '../exerciseTipo.js'

// Zonas de la pregunta "¿Querés enfocarte en alguna parte del cuerpo?" (respuestas.prioridades: hasta 2 claves;
// [] = todo el cuerpo por igual). grupos: los grupos musculares del catálogo (MUSCLE_GROUPS) de cada zona.
export const ZONAS = {
  gluteos: { label: 'Glúteos', grupos: ['Glúteos', 'Abductores'] },
  piernas: { label: 'Piernas', grupos: ['Cuádriceps', 'Isquios', 'Aductores', 'Gemelos'] },
  espalda: { label: 'Espalda', grupos: ['Espalda'] },
  pecho:   { label: 'Pecho', grupos: ['Pecho'] },
  hombros: { label: 'Hombros', grupos: ['Hombros'] },
  brazos:  { label: 'Brazos', grupos: ['Bíceps', 'Tríceps'] },
  abdomen: { label: 'Abdomen', grupos: ['Abdominales', 'Core & Estabilidad'] },
}
export const ZONA_KEYS = Object.keys(ZONAS)
export const zonaLabel = (key) => ZONAS[key]?.label ?? key

// Grupos. 'Core' reúne Abdominales y Core & Estabilidad (grupoDe).
export const MAYORES = ['Glúteos', 'Cuádriceps', 'Isquios', 'Espalda', 'Pecho', 'Hombros']
export const MENORES = ['Gemelos', 'Abductores', 'Aductores', 'Bíceps', 'Tríceps', 'Core']
export const ABAJO = ['Glúteos', 'Isquios', 'Cuádriceps', 'Abductores', 'Aductores', 'Gemelos']
export const ARRIBA = ['Espalda', 'Pecho', 'Hombros', 'Bíceps', 'Tríceps']
export const grupoDe = (muscle) => (muscle === 'Abdominales' || muscle === 'Core & Estabilidad' ? 'Core' : muscle)

// Patrón de piernas según el `pattern` del catálogo.
export const PATRON_PIERNAS = {
  empuje_cadera: 'cadera', bisagra: 'cadera', extension_cadera: 'cadera', curl_femoral: 'cadera',
  sentadilla: 'rodilla', zancada: 'rodilla', extension_rodilla: 'rodilla',
  abduccion: 'liviano', aduccion: 'liviano', gemelos: 'liviano',
} // 'dorsiflexion' (tibial anterior) queda afuera a propósito: no cuenta como gemelos ni como liviano de piernas
export const patronPiernas = (ex) => PATRON_PIERNAS[ex?.pattern] ?? null

// Tipo de trabajo de arriba. Los fondos (pattern 'triceps') empujan; el resto de tríceps, bíceps, vuelos posteriores,
// face pull y elevaciones laterales no cuentan como tracción ni empuje.
const TIPO_ARRIBA = {
  traccion_horizontal: 'traccion_horizontal', traccion_vertical: 'traccion_vertical',
  empuje_horizontal: 'empuje', empuje_vertical: 'empuje', aperturas: 'empuje',
}
export function tipoArriba(ex) {
  if (!ex) return null
  if (TIPO_ARRIBA[ex.pattern]) return TIPO_ARRIBA[ex.pattern]
  return ex.pattern === 'triceps' && /fondos/i.test(ex.name ?? '') ? 'empuje' : null
}
// Carga en la espalda baja (H7): la marca del catálogo o una demanda lumbar alta en los metadatos.
export const cargaEspaldaBaja = (ex) => !!ex?.cargaEspaldaBaja || EXERCISE_METADATA[ex?.id]?.columna?.demandaLumbar === 'alta'
export const esTraccion = (ex) => tipoArriba(ex)?.startsWith('traccion') ?? false

export const pesado = (ex) => ex?.level === 'A' || ex?.level === 'B'

export const SERIES_PLAN = 3 // series de un ejercicio planificado sin dato
export const SERIES_PRINCIPAL = 2 // un músculo (o un patrón pesado) cuenta con 2 series o más

const POR_ID = new Map(exercises.map(e => [e.id, e]))
export const ejercicio = (id, catalogo = null) => (catalogo ? catalogo.find(e => e.id === id) : POR_ID.get(id)) ?? null

const seriesReales = (sets) => (sets ?? []).filter(s => Number(s?.reps) > 0 || Number(s?.weight) > 0).length

// Sesión en cualquiera de sus formas → { planificada, ejercicios: [{ id, series }] }:
//   · rutina del plan { ids } (o un array de ids): planificada, SERIES_PLAN por ejercicio;
//   · { ejercicios: [{ id, series? }], planificada? }: como venga (planificada por defecto);
//   · entrenamiento hecho { exercises: [{ exerciseId, sets }] }: no planificada, series reales (con reps o peso).
export function normalizarSesion(s) {
  if (Array.isArray(s)) return { planificada: true, ejercicios: s.map(id => ({ id, series: SERIES_PLAN })) }
  if (Array.isArray(s?.exercises)) {
    return { planificada: false, ejercicios: s.exercises.map(e => ({ id: e.exerciseId, series: seriesReales(e.sets) })) }
  }
  if (Array.isArray(s?.ejercicios)) {
    return {
      planificada: s.planificada !== false,
      ejercicios: s.ejercicios.map(e => (typeof e === 'string' ? { id: e, series: SERIES_PLAN } : { id: e.id, series: e.series ?? SERIES_PLAN })),
    }
  }
  if (Array.isArray(s?.ids)) return { planificada: true, ejercicios: s.ids.map(id => ({ id, series: s.series?.[id] ?? SERIES_PLAN })) }
  return { planificada: s?.planificada !== false, ejercicios: [] }
}

// Resumen de una o varias sesiones (un día):
//   musculos      { músculo del catálogo: series } solo los principales (2+ series; los secundarios no cuentan)
//   piernasPesado ['cadera'] / ['rodilla'] / los dos / []: un ejercicio pesado de ese patrón con 2+ series
//   bisagra, traccion, empuje (series), espaldaBaja (algo con cargaEspaldaBaja), remoEspaldaBaja (remo con
//   cargaEspaldaBaja), tiposEspalda (tracción horizontal/vertical de los ejercicios de Espalda), idsEspalda,
//   abajo / arriba (algún ejercicio de ABAJO / ARRIBA), ids, fuerza (hay algún ejercicio con series).
export function resumirSesion(sesiones, { catalogo = null } = {}) {
  const lista = (Array.isArray(sesiones) && sesiones.length && typeof sesiones[0] !== 'string' ? sesiones : [sesiones]).map(normalizarSesion)
  const r = {
    musculos: {}, piernasPesado: [], bisagra: false, traccion: 0, empuje: 0, espaldaBaja: false, remoEspaldaBaja: false,
    tiposEspalda: [], idsEspalda: [], abajo: false, arriba: false, ids: [], fuerza: false,
  }
  const series = {}
  const pesadas = new Set()
  const tipos = new Set()
  for (const ses of lista) {
    for (const { id, series: n } of ses.ejercicios) {
      const ex = ejercicio(id, catalogo)
      if (!ex || !(n > 0)) continue
      r.fuerza = true
      r.ids.push(id)
      if (!trabajaSuCategoria(ex)) continue
      series[ex.muscle] = (series[ex.muscle] ?? 0) + n
      const patron = patronPiernas(ex)
      if (patron && patron !== 'liviano' && pesado(ex) && n >= SERIES_PRINCIPAL) pesadas.add(patron)
      const tipo = tipoArriba(ex)
      if (tipo === 'empuje') r.empuje += n
      else if (tipo) r.traccion += n
      if (ex.pattern === 'bisagra') r.bisagra = true
      if (cargaEspaldaBaja(ex)) {
        r.espaldaBaja = true
        if (tipo === 'traccion_horizontal') r.remoEspaldaBaja = true
      }
      if (ex.muscle === 'Espalda') { r.idsEspalda.push(id); if (tipo) tipos.add(tipo) }
      if (ABAJO.includes(ex.muscle)) r.abajo = true
      if (ARRIBA.includes(ex.muscle)) r.arriba = true
    }
  }
  for (const [m, n] of Object.entries(series)) if (n >= SERIES_PRINCIPAL) r.musculos[m] = n
  r.piernasPesado = ['cadera', 'rodilla'].filter(p => pesadas.has(p))
  r.tiposEspalda = [...tipos].sort()
  return r
}

// Grupos (de grupoDe) principales de un resumen.
export const gruposPrincipales = (resumen) => new Set(Object.keys(resumen?.musculos ?? {}).map(grupoDe))
// ¿La zona está en el resumen (algún grupo de la zona como principal)?
export const zonaEn = (zona, resumen) => (ZONAS[zona]?.grupos ?? []).some(g => resumen?.musculos?.[g] != null)
// Series de una zona en un resumen (solo músculos principales).
export const seriesZona = (zona, resumen) => (ZONAS[zona]?.grupos ?? []).reduce((acc, g) => acc + (resumen?.musculos?.[g] ?? 0), 0)
