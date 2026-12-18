// Lectura única de la clasificación de un ejercicio: une el catálogo (exercises.js) con sus metadatos
// (exerciseMetadata.js). Funciones puras: no modifican el ejercicio ni lo que está guardado en Firestore.
// Lo usan el conteo muscular del plan (weekPlan/musculos.js) y los nombres de las sesiones (sessionName.js). Ver LOGICA_TECNICA.md, "Biblioteca: modelo de clasificación".
import { canonicalExerciseId, exercises, indicePorNombre } from '../data/exercises.js'
import { EXERCISE_METADATA, MUSCULOS } from '../data/exerciseMetadata.js'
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

export const REGIONES = ['inferior', 'superior', 'core', 'cuerpo_completo', 'movilidad']

// Formas de progresar un ejercicio. palanca: alargar el brazo de palanca; altura: del cajón, del apoyo o del salto.
export const VIAS_PROGRESION = [
  'carga', 'repeticiones', 'tiempo', 'rango', 'tempo', 'unilateral', 'palanca', 'inestabilidad', 'altura',
]
// Qué se incrementa. peso_corporal: la resistencia es el propio cuerpo (la vía 'carga' sería un lastre).
// sin_carga: no se le agrega resistencia (saltos y movilidad).
export const CARGAS = [
  'barra', 'mancuerna', 'kettlebell', 'maquina_polea', 'banda', 'tobillera', 'peso_corporal', 'sin_carga',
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

// ─── Conteo muscular ──────────────────────────────────────────────────────────────────────────────────────
// Músculo anatómico → grupo de MUSCLE_GROUPS en el que se cuenta: uno solo por músculo, para no sumar dos veces. null =
// la app no tiene un grupo para él o sumarlo engañaría, y no se cuenta:
//   psoas, rotadores externos de cadera, tibial anterior, peroneos, serrato y flexores del antebrazo: sin grupo propio;
//   trapecio superior: lo trabajan los presses y los paseos, no los remos. En Espalda sumaría volumen que no es de espalda.
export const GRUPO_DE_MUSCULO = {
  gluteo_mayor: 'Glúteos',
  gluteo_medio: 'Abductores', gluteo_menor: 'Abductores', tensor_fascia_lata: 'Abductores',
  isquiosurales: 'Isquios', cuadriceps: 'Cuádriceps', aductores: 'Aductores', aductor_mayor: 'Aductores',
  gastrocnemio: 'Gemelos', soleo: 'Gemelos',
  dorsal_ancho: 'Espalda', trapecio_medio: 'Espalda', trapecio_inferior: 'Espalda', romboides: 'Espalda',
  pectoral_mayor: 'Pecho', pectoral_mayor_clavicular: 'Pecho',
  deltoides_anterior: 'Hombros', deltoides_medio: 'Hombros', deltoides_posterior: 'Hombros', manguito_rotador: 'Hombros',
  triceps: 'Tríceps', biceps: 'Bíceps', braquial: 'Bíceps', braquiorradial: 'Bíceps',
  recto_abdominal: 'Abdominales', oblicuos: 'Abdominales', transverso_abdominal: 'Abdominales',
  erectores_espinales: 'Core & Estabilidad', multifidos: 'Core & Estabilidad', cuadrado_lumbar: 'Core & Estabilidad',
  psoas_iliaco: null, rotadores_externos_cadera: null, tibial_anterior: null, peroneos: null, serrato_anterior: null,
  flexores_antebrazo: null, trapecio_superior: null,
}
// Cuánto suma una serie según el papel del músculo (método fraccional, Pelland et al. 2024).
export const PESO_PRINCIPAL = 1
export const PESO_SECUNDARIO = 0.5

const gruposCache = new Map()
// Grupos que trabaja un ejercicio del catálogo: { directos, indirectos }. Un grupo con un músculo principal es directo
// aunque otro de sus músculos sea secundario. Fuera del catálogo o en movilidad: ninguno (no se cuentan).
export function gruposDeEjercicio(id) {
  if (!gruposCache.has(id)) {
    const m = EXERCISE_METADATA[id]
    const de = (lista) => [...new Set((lista ?? []).map(x => GRUPO_DE_MUSCULO[x]).filter(Boolean))]
    const directos = m && !m.movilidad ? de(m.principales) : []
    gruposCache.set(id, { directos, indirectos: m && !m.movilidad ? de(m.secundarios).filter(g => !directos.includes(g)) : [] })
  }
  return gruposCache.get(id)
}

// ─── Alternativas ────────────────────────────────────────────────────────────────────────────────────────
// Patrones entre los que un ejercicio puede reemplazar a otro. Uno puede estar en más de un grupo. Heurística.
const PATRONES_COMPATIBLES = [
  ['extension_cadera', 'bisagra_cadera'],
  ['sentadilla', 'zancada_unilateral', 'extension_rodilla'],
  ['empuje_horizontal', 'aduccion_horizontal_hombro'],
  ['empuje_vertical', 'abduccion_hombro'],
  ['traccion_horizontal', 'traccion_vertical'],
  ['traccion_horizontal', 'abduccion_horizontal_hombro'],
  ['core_flexion', 'core_rotacion'],
  ['core_antiextension', 'core_antirrotacion', 'core_estabilizacion_lateral', 'carga_transportada'],
  ['salto_reactivo', 'salto_vertical', 'salto_lateral', 'salto_horizontal'],
]
export const patronesCompatibles = (a, b) => a === b || PATRONES_COMPATIBLES.some(g => g.includes(a) && g.includes(b))

// Una porción cuenta como su músculo: el press inclinado y el de banca comparten el pectoral mayor.
const MUSCULO_ENTERO = { pectoral_mayor_clavicular: 'pectoral_mayor', aductor_mayor: 'aductores' }
const entero = (m) => MUSCULO_ENTERO[m] ?? m
const principalesDe = (datos) => new Set((datos.movilidad ? datos.movilidad.estira : datos.principales).map(entero))

// Por qué un ejercicio del catálogo NO es una alternativa coherente de otro ([] = lo es):
// 'mismo' | 'tipo' | 'musculo' (ningún principal en común) | 'patron'.
export function problemasAlternativa(id, altId) {
  if (id === altId) return ['mismo']
  const [a, b] = [EXERCISE_METADATA[id], EXERCISE_METADATA[altId]]
  const comunes = principalesDe(b)
  return [
    ...(getExerciseTipo(POR_ID.get(id)) !== getExerciseTipo(POR_ID.get(altId)) ? ['tipo'] : []),
    ...([...principalesDe(a)].some(m => comunes.has(m)) ? [] : ['musculo']),
    ...(patronesCompatibles(a.patron, b.patron) ? [] : ['patron']),
  ]
}

const DE_BARRA = ['barra_discos', 'barra_z', 'landmine']
const DE_MAQUINA = ['maquina', 'polea']
const necesita = (equipo, elementos) => equipo.every(opcion => opcion.some(x => elementos.includes(x)))
const NIVELES = ['baja', 'media', 'alta']

// Alternativas de un ejercicio, de la más cercana a la menos: [{ id, cambiaEquipo, equipo, estabilidad }].
//   cambiaEquipo  true si ninguna de sus opciones de equipo coincide con una del original
//   equipo        'igual' | 'sin_equipo' | 'sin_maquina' | 'sin_barra' | 'otro'
//   estabilidad   'mas' | 'menos' | 'igual' que el original; null en movilidad
// [] si no tiene una coherente o si el ejercicio no está en el catálogo.
export function alternativasDe(entrada) {
  const { datos } = clasificarEjercicio(entrada)
  return (datos?.alternativasIds ?? []).map(id => {
    const alt = EXERCISE_METADATA[id]
    const clave = (opcion) => [...opcion].sort().join('+')
    const propias = new Set(datos.equipo.map(clave))
    const cambiaEquipo = !alt.equipo.some(o => propias.has(clave(o)))
    const evita = (elementos) => necesita(datos.equipo, elementos) && !necesita(alt.equipo, elementos)
    const equipo = !cambiaEquipo ? 'igual'
      : alt.equipo.some(o => o.every(x => x === 'sin_equipo')) ? 'sin_equipo'
        : evita(DE_MAQUINA) ? 'sin_maquina' : evita(DE_BARRA) ? 'sin_barra' : 'otro'
    const salto = datos.movilidad ? null : Math.sign(NIVELES.indexOf(alt.estabilidad) - NIVELES.indexOf(datos.estabilidad))
    return { id, cambiaEquipo, equipo, estabilidad: salto === null ? null : ['menos', 'igual', 'mas'][salto + 1] }
  })
}

// Región que corresponde a los principales de unos metadatos: las de sus músculos, sin repetir.
export const regionesDePrincipales = (datos) => [...new Set((datos.principales ?? []).map(m => MUSCULOS[m].region))]
