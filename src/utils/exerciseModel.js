// Lectura única de la clasificación de un ejercicio: une el catálogo (exercises.js) con sus metadatos
// (exerciseMetadata.js). Funciones puras: no modifican el ejercicio ni lo que está guardado en Firestore.
// Todavía no lo usa ninguna regla del motor. Ver LOGICA_TECNICA.md, "Biblioteca: modelo de clasificación".
import { canonicalExerciseId, exercises, indicePorNombre } from '../data/exercises.js'
import { EXERCISE_METADATA } from '../data/exerciseMetadata.js'
import { EXERCISE_TIPOS, getExerciseTipo } from './exerciseTipo.js'

// Patrones anatómicos y su región. El agrupamiento funcional del motor (`pattern` + PATRON_PIERNAS) es otra cosa.
export const PATRONES_ANATOMICOS = {
  extension_cadera: 'inferior', bisagra_cadera: 'inferior', sentadilla: 'inferior', zancada_unilateral: 'inferior',
  extension_rodilla: 'inferior', flexion_rodilla: 'inferior', abduccion_cadera: 'inferior', aduccion_cadera: 'inferior',
  flexion_plantar: 'inferior', flexion_dorsal: 'inferior',
  empuje_horizontal: 'superior', empuje_vertical: 'superior', traccion_horizontal: 'superior', traccion_vertical: 'superior',
  flexion_codo: 'superior', extension_codo: 'superior', abduccion_hombro: 'superior',
  aduccion_horizontal_hombro: 'superior', abduccion_horizontal_hombro: 'superior',
  core_flexion: 'core', core_rotacion: 'core', core_antirrotacion: 'core', core_antiextension: 'core',
  core_estabilizacion_lateral: 'core', carga_transportada: 'core',
  salto_reactivo: 'inferior', salto_vertical: 'inferior', salto_lateral: 'inferior', salto_horizontal: 'inferior',
  movilidad: 'movilidad',
}

export const ELEMENTOS_EQUIPO = {
  sin_equipo: 'Sin equipo', mancuernas: 'Mancuernas', barra_discos: 'Barra y discos', barra_z: 'Barra Z', disco: 'Disco',
  banda: 'Banda', tobilleras: 'Tobilleras', banco: 'Banco', banco_inclinado: 'Banco inclinado', banco_romano: 'Banco romano',
  cajon_step: 'Cajón, step o escalón', fitball: 'Fitball', kettlebell: 'Kettlebell', polea: 'Polea', maquina: 'Máquina',
  barra_dominadas: 'Barra de dominadas', landmine: 'Barra con landmine', soga: 'Soga', rueda_abdominal: 'Rueda abdominal',
  pared: 'Pared', anclaje_pies: 'Anclaje de pies o compañero',
}

// Vocabularios oficiales. Para usar un valor nuevo hay que agregarlo acá: los tests fallan ante uno desconocido.
export const ACCIONES = [
  'extension_cadera', 'extension_rodilla', 'rotacion_externa_cadera', 'extension_tronco', 'flexion_rodilla',
  'abduccion_cadera', 'aduccion_cadera', 'antiinclinacion_lateral_tronco', 'flexion_plantar', 'flexion_dorsal',
  'aduccion_hombro', 'extension_hombro', 'flexion_codo', 'retraccion_escapular', 'abduccion_horizontal_hombro',
  'rotacion_externa_hombro', 'aduccion_horizontal_hombro', 'extension_codo', 'flexion_hombro', 'abduccion_hombro',
  'antiextension_tronco', 'antirrotacion_tronco', 'flexion_tronco', 'rotacion_tronco', 'flexion_cadera',
]

// 'variable': admite más de una posición (ver `opciones`). 'sin_definir': no se sabe.
export const APOYOS = [
  'banco_espalda', 'de_pie', 'de_pie_unilateral', 'tendido_supino', 'tendido_prono', 'de_pie_asimetrico',
  'maquina_prono', 'arrodillado', 'banco_romano', 'maquina_sentado', 'pared', 'maquina_de_pie', 'cuadrupedia',
  'tendido_lateral', 'plancha_lateral', 'sentado', 'colgado', 'inclinado_sin_apoyo', 'apoyo_mano', 'apoyo_pecho',
  'tendido_inclinado', 'plancha', 'apoyo_manos', 'sentado_sin_apoyo', 'variable', 'sin_definir',
]

export const LADOS = ['bilateral', 'unilateral', 'alternado', 'asimetrico', 'variable', 'sin_definir']

export const FAMILIAS = [
  'puente_hip_thrust', 'bisagra_balistica', 'split_squat', 'step_up', 'estocada', 'patada_gluteo', 'sentadilla',
  'bisagra', 'curl_femoral', 'extension_tronco', 'prensa_hack', 'extension_rodilla', 'paso_lateral_banda', 'aduccion',
  'abduccion_rodilla_flexionada', 'abduccion_pierna_extendida', 'plancha_lateral', 'salto_tobillo',
  'elevacion_talones_rodilla_extendida', 'elevacion_talones_rodilla_flexionada', 'dorsiflexion', 'jalon_dominada',
  'remo', 'hombro_posterior', 'press_pecho', 'aperturas', 'press_hombros', 'elevacion_hombro', 'fondos',
  'extension_codo', 'curl_biceps', 'rollout', 'plancha_dinamica', 'crunch', 'elevacion_piernas', 'rotacion_tronco',
  'estabilidad_suelo', 'plancha_frontal', 'antirrotacion', 'carga_transportada', 'salto_bilateral',
  'salto_unilateral', 'movilidad_cadera', 'movilidad_tobillo', 'movilidad_columna_toracica', 'movilidad_columna',
  'movilidad_hombro',
]

export const CONFIANZAS = ['alto', 'medio', 'heuristica', 'pendiente']

// Listas de músculos: [] = se revisó y no hay ninguno relevante; 'sin_definir' = no se sabe.
export const ESTADOS_LISTA = ['definido', 'ninguno', 'desconocido']
export function estadoLista(lista) {
  if (!Array.isArray(lista)) return 'desconocido'
  return lista.length ? 'definido' : 'ninguno'
}
const PAPELES = ['principales', 'secundarios', 'estabilizadores']

export const ESTADOS_CLASIFICACION = ['completo', 'parcial', 'desconocido']

const POR_ID = new Map(exercises.map(e => [e.id, e]))
const POR_NOMBRE = indicePorNombre(exercises)
const tieneMetadatos = (id) => Object.prototype.hasOwnProperty.call(EXERCISE_METADATA, id)

// Ejercicio del catálogo al que corresponde una entrada (del catálogo, propia o guardada en un entrenamiento). Por id o
// alias; por nombre exacto (actual o anterior) solo las alternativas `alt-…`. Uno propio NO se asocia por el nombre:
// no sabemos si es igual.
function enCatalogo(entrada) {
  const id = entrada?.exerciseId ?? entrada?.id
  const canonico = canonicalExerciseId(id)
  const ex = POR_ID.get(canonico)
  if (ex) return { ex, origen: canonico === id ? 'catalogo' : 'alias' }
  const porNombre = typeof id === 'string' && id.startsWith('alt-') ? POR_NOMBRE.get(entrada.name) : null
  return porNombre ? { ex: porNombre, origen: 'alternativa' } : { ex: null, origen: entrada ? 'fuera_de_catalogo' : null }
}

// Qué le falta a unos metadatos para estar completos. Una decisión abierta siempre cuenta.
export function faltantesDe(datos, listas = {}) {
  return [
    ...PAPELES.filter(p => listas?.[p] === 'desconocido'),
    ...(datos.lado === 'sin_definir' ? ['lado'] : []),
    ...(datos.apoyo === 'sin_definir' ? ['apoyo'] : []),
    ...(datos.confianza === 'pendiente' ? ['validacion'] : []),
    ...(datos.decision ? ['decision'] : []),
  ]
}

// Clasificación de un ejercicio en cualquiera de sus formas:
//   estado     'completo' | 'parcial' (algo sin definir, pendiente de validar o con una decisión abierta; o solo se
//              conoce el músculo) | 'desconocido' (ni siquiera el músculo)
//   origen     'catalogo' | 'alias' | 'alternativa' | 'fuera_de_catalogo' | null
//   faltantes  qué no se sabe
//   listas     { principales, secundarios, estabilizadores }: 'definido' | 'ninguno' | 'desconocido'; null en movilidad,
//              donde no corresponde
//   muscle     la categoría que se muestra en pantalla, tal cual está guardada
//   datos      los metadatos (exerciseMetadata.js) o null. Nunca se inventan.
export function clasificarEjercicio(entrada) {
  const { ex, origen } = enCatalogo(entrada)
  if (!ex || !tieneMetadatos(ex.id)) {
    const muscle = entrada?.muscle || null
    return {
      id: entrada?.exerciseId ?? entrada?.id ?? null, estado: muscle ? 'parcial' : 'desconocido', origen, muscle,
      tipo: EXERCISE_TIPOS.includes(entrada?.tipo) ? entrada.tipo : null,
      faltantes: [...(muscle ? [] : ['muscle']), 'musculos', 'patron', 'columna', 'equipo'],
      listas: Object.fromEntries(PAPELES.map(p => [p, 'desconocido'])), datos: null,
    }
  }
  const datos = EXERCISE_METADATA[ex.id]
  const listas = datos.movilidad ? null : Object.fromEntries(PAPELES.map(p => [p, estadoLista(datos[p])]))
  const faltantes = faltantesDe(datos, listas)
  return {
    id: ex.id, estado: faltantes.length ? 'parcial' : 'completo', origen, muscle: entrada.muscle ?? ex.muscle,
    tipo: getExerciseTipo(ex), faltantes, listas, datos,
  }
}

// ¿Se puede hacer con estos elementos? null si no se conoce el equipo. El generador sigue usando isBasicEquip.
export function sePuedeHacerCon(entrada, elementos) {
  const equipo = clasificarEjercicio(entrada).datos?.equipo
  if (!equipo) return null
  const hay = new Set(['sin_equipo', ...elementos])
  return equipo.some(opcion => opcion.every(x => hay.has(x)))
}

// Ids del catálogo de la misma familia de movimiento (sin el propio ejercicio). [] si no se conoce.
export function mismaFamilia(entrada) {
  const c = clasificarEjercicio(entrada)
  if (!c.datos) return []
  return exercises.filter(e => e.id !== c.id && EXERCISE_METADATA[e.id]?.familia === c.datos.familia).map(e => e.id)
}
