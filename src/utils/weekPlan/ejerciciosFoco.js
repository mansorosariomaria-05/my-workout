// Ejercicios de cada foco del plan (focos.js) dentro de un bloque de 6 semanas: elegirEjerciciosFoco arma una sesión
// (huecos de abajo, de arriba, complemento y saltos), elegirEjerciciosSemana arma todas las de una semana y las audita.
// Funciones puras. Lo usa construirSemana (semanasPlan.js), básica y con máquinas. Ver LOGICA_TECNICA.md, sección
// "Ejercicios del bloque".
import { exercises as CATALOG } from '../../data/exercises.js'
import { EXERCISE_METADATA } from '../../data/exerciseMetadata.js'
import { isStrengthExercise, trabajaSuCategoria } from '../exerciseTipo.js'
import { isBasicEquip, excludedIds, historyScore } from '../routineGenerator.js'
import { parCompatible } from '../superseries.js'
import { nombreSesion } from '../sessionName.js'
import { addDays, daysBetween, mondayOf } from '../weeks.js'
import { sinMejora, SEMANAS_BLOQUE } from './rutinas.js'
import { EJERCICIOS_POR_MINUTOS } from '../correr/textos.js'
import { FOCOS, nombreFoco, composicionFoco } from './focos.js'
import { auditarSemana } from './auditor.js'
import {
  ZONAS, MAYORES, MENORES, ARRIBA, grupoDe, patronPiernas, tipoArriba, pesado, resumirSesion, zonaEn, SERIES_PLAN, cargaEspaldaBaja,
} from './musculos.js'

const POR_ID = new Map(CATALOG.map(e => [e.id, e]))
const byId = (id) => POR_ID.get(id) ?? null
const CORE = ['core_flexion', 'core_antiextension', 'core_rotacion', 'carga']
const LEVEL_RANK = { A: 0, B: 1, C: 2, D: 3 }
const NIVEL_ACCESORIO = { B: 0, C: 1, A: 2, D: 3 }

// Cantidad de ejercicios por minutos (con los saltos): 30 → 4 · 45 → 5 · 60 → 6 · 75 → 6 · 90 → 7. Con 75 y 90, 4
// series en el principal de abajo y en los ejercicios de zonas prioritarias (SERIES_LARGA); el resto, 3.
export const SERIES_BASE = SERIES_PLAN
export const SERIES_LARGA = 4
export const MINUTOS_SERIES_LARGA = 75
export function cantidadFoco(minutos) {
  const m = Number(minutos) || 60
  const claves = Object.keys(EJERCICIOS_POR_MINUTOS).map(Number)
  return EJERCICIOS_POR_MINUTOS[claves.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a))]
}

// ─── Huecos de cada foco ────────────────────────────────────────────────────────────────────────────────────────
// h(rol, clave, patterns, opts). rol: abajo | arriba | complemento | salto. principal: el compuesto del foco (solo
// básico, nivel A o B en las piernas). muscles: músculos admitidos (estricto).
const h = (rol, clave, patterns, opts = {}) => ({ rol, clave, patterns, ...opts })
export const HUECOS_FOCO = {
  A: {
    abajo: [
      h('abajo', 'ab1', ['empuje_cadera'], { principal: true, muscles: ['Glúteos'] }),
      h('abajo', 'ab2', ['curl_femoral', 'extension_cadera']),
      h('abajo', 'ab3', ['abduccion', 'aduccion']),
    ],
    arriba: [
      h('arriba', 'ar1', ['empuje_horizontal'], { principal: true, muscles: ['Pecho'] }),
      h('arriba', 'ar2', ['traccion_horizontal']),
    ],
  },
  B: {
    abajo: [
      h('abajo', 'ab1', ['sentadilla', 'zancada'], { principal: true, muscles: ['Cuádriceps'] }),
      h('abajo', 'ab2', ['zancada', 'sentadilla']),
      h('abajo', 'ab3', ['aduccion', 'abduccion', 'extension_rodilla']),
    ],
    arriba: [
      h('arriba', 'ar1', ['empuje_vertical'], { principal: true, muscles: ['Hombros'] }),
      h('arriba', 'ar2', ['traccion_vertical']),
    ],
    saltos: true,
  },
  C: {
    abajo: [
      h('abajo', 'ab1', ['bisagra', 'curl_femoral'], { principal: true, muscles: ['Isquios'] }),
      h('abajo', 'ab2', ['empuje_cadera', 'extension_cadera'], { muscles: ['Glúteos'] }),
      h('abajo', 'ab3', ['curl_femoral', 'abduccion', 'aduccion']),
    ],
    arriba: [
      h('arriba', 'ar1', ['traccion_horizontal'], { principal: true }),
      h('arriba', 'ar2', ['biceps', 'triceps']),
    ],
  },
  // Sin espalda: core en el lugar de la tracción (C, bíceps y tríceps).
  AN: {
    abajo: [
      h('abajo', 'ab1', ['empuje_cadera'], { principal: true, muscles: ['Glúteos'] }),
      h('abajo', 'ab2', ['curl_femoral', 'extension_cadera']),
      h('abajo', 'ab3', ['abduccion', 'aduccion']),
    ],
    arriba: [
      h('arriba', 'ar1', ['empuje_horizontal'], { principal: true, muscles: ['Pecho'] }),
      h('arriba', 'ar2', CORE),
    ],
  },
  BN: {
    abajo: [
      h('abajo', 'ab1', ['sentadilla', 'zancada'], { principal: true, muscles: ['Cuádriceps'] }),
      h('abajo', 'ab2', ['zancada', 'sentadilla']),
      h('abajo', 'ab3', ['aduccion', 'abduccion', 'extension_rodilla']),
    ],
    arriba: [
      h('arriba', 'ar1', ['empuje_vertical'], { principal: true, muscles: ['Hombros'] }),
      h('arriba', 'ar2', CORE),
    ],
    saltos: true,
  },
  BP: {
    abajo: [
      h('abajo', 'ab1', ['sentadilla', 'zancada'], { principal: true, muscles: ['Cuádriceps'] }),
      h('abajo', 'ab2', ['zancada', 'sentadilla']),
      h('abajo', 'ab3', ['aduccion', 'abduccion', 'extension_rodilla']),
    ],
    arriba: [
      h('arriba', 'ar1', ['empuje_horizontal'], { principal: true, muscles: ['Pecho'] }),
      h('arriba', 'ar2', CORE),
    ],
    saltos: true,
  },
  BL: {
    abajo: [
      h('abajo', 'ab1', ['sentadilla', 'zancada'], { principal: true, muscles: ['Cuádriceps'] }),
      h('abajo', 'ab2', ['zancada', 'sentadilla']),
      h('abajo', 'ab3', ['aduccion', 'abduccion', 'extension_rodilla']),
    ],
    arriba: [
      h('arriba', 'ar1', ['elevacion_lateral', 'deltoides_posterior'], { muscles: ['Hombros'] }),
      h('arriba', 'ar2', CORE),
    ],
    saltos: true,
  },
  CN: {
    abajo: [
      h('abajo', 'ab1', ['bisagra', 'curl_femoral'], { principal: true, muscles: ['Isquios'] }),
      h('abajo', 'ab2', ['empuje_cadera', 'extension_cadera'], { muscles: ['Glúteos'] }),
      h('abajo', 'ab3', ['curl_femoral', 'abduccion', 'aduccion']),
    ],
    arriba: [
      h('arriba', 'ar1', ['biceps']),
      h('arriba', 'ar2', ['triceps']),
    ],
  },
  D: {
    abajo: [
      h('abajo', 'ab1', ['abduccion'], { muscles: ['Abductores'] }),
      h('abajo', 'ab2', ['gemelos']),
      h('abajo', 'ab3', CORE),
    ],
    arriba: [
      h('arriba', 'ar1', ['elevacion_lateral', 'deltoides_posterior'], { muscles: ['Hombros'] }),
      h('arriba', 'ar2', ['biceps', 'triceps']),
    ],
  },
  // Solo arriba: la lista completa en orden (los primeros N).
  S1: {
    solo: [
      h('arriba', 's1', ['traccion_vertical'], { principal: true }),
      h('arriba', 's2', ['empuje_horizontal'], { principal: true, muscles: ['Pecho'] }),
      h('arriba', 's3', ['deltoides_posterior'], { muscles: ['Espalda'] }),
      h('arriba', 's4', CORE),
      h('arriba', 's5', CORE),
      h('arriba', 's6', CORE),
      h('arriba', 's7', CORE),
    ],
  },
  S2: {
    solo: [
      h('arriba', 's1', ['empuje_vertical'], { principal: true, muscles: ['Hombros'] }),
      h('arriba', 's2', ['traccion_horizontal'], { principal: true }),
      h('arriba', 's3', ['biceps']),
      h('arriba', 's4', ['triceps']),
      h('arriba', 's5', ['elevacion_lateral']),
      h('arriba', 's6', CORE),
      h('arriba', 's7', ['deltoides_posterior'], { muscles: ['Hombros'] }),
    ],
  },
  FA: {
    abajo: [
      h('abajo', 'ab1', ['empuje_cadera', 'bisagra'], { principal: true }),
      h('abajo', 'ab2', ['sentadilla', 'zancada', 'extension_rodilla', 'curl_femoral']), // curl si faltan isquios (preferir)
      h('abajo', 'ab3', ['curl_femoral', 'abduccion', 'aduccion']),
    ],
    arriba: [
      h('arriba', 'ar1', ['traccion_horizontal'], { principal: true }),
      h('arriba', 'ar2', ['empuje_vertical'], { muscles: ['Hombros'] }),
    ],
  },
  FAP: {
    abajo: [
      h('abajo', 'ab1', ['empuje_cadera', 'bisagra'], { principal: true, muscles: ['Glúteos'] }),
      h('abajo', 'ab2', ['sentadilla', 'zancada', 'extension_rodilla', 'curl_femoral']),
      h('abajo', 'ab3', ['curl_femoral', 'abduccion', 'aduccion']),
    ],
    arriba: [
      h('arriba', 'ar1', ['traccion_horizontal'], { principal: true }),
      h('arriba', 'ar2', ['empuje_horizontal'], { principal: true, muscles: ['Pecho'] }),
      h('arriba', 'ar3', ['deltoides_posterior', 'elevacion_lateral'], { muscles: ['Hombros'] }),
    ],
    recorte: ['ab1', 'ar1', 'ar2', 'ar3', 'ab2', 'ab3', 'co1'],
    orden: ['ab1', 'ar3', 'ar1', 'ar2', 'ab2', 'ab3', 'co1'],
    pares: [['ab1', 'ar3'], ['ar1', 'ar2'], ['ab3', 'co1']], // la versión corta (dos pares) conserva los cuatro imprescindibles
  },
  FB: {
    abajo: [
      h('abajo', 'ab1', ['sentadilla', 'zancada'], { principal: true, muscles: ['Cuádriceps'] }),
      h('abajo', 'ab2', ['curl_femoral', 'empuje_cadera', 'extension_cadera']),
      h('abajo', 'ab3', ['abduccion', 'aduccion', 'gemelos']),
    ],
    arriba: [
      h('arriba', 'ar1', ['empuje_horizontal'], { principal: true, muscles: ['Pecho'] }),
      h('arriba', 'ar2', ['traccion_vertical']),
    ],
    saltos: true,
  },
}
const SALTO = h('salto', 'salto', ['salto'])
const COMPLEMENTO = (n) => h('complemento', n === 1 ? 'co1' : 'co2', [])
// Orden de recorte por minutos: con 4, 2 de abajo + 2 de arriba (la tracción no se pierde); con 5, 3 + 2.
const ORDEN_RECORTE = ['ab1', 'ar1', 'ar2', 'ab2', 'ab3', 'co1', 'co2']
// Pares (superseries): abajo 1 ↔ arriba 1 · abajo 2 ↔ arriba 2 · abajo 3 ↔ complemento; solo arriba, de a dos.
const PARES_FOCO = [['ab1', 'ar1'], ['ab2', 'ar2'], ['ab3', 'co1']]
const PARES_SOLO = [['s1', 's2'], ['s3', 's4'], ['s5', 's6']]
const paresDe = (def) => (def.solo ? PARES_SOLO : def.pares ?? PARES_FOCO)

// Huecos de la sesión, en el orden de los pares, recortados a la cantidad (los saltos ocupan un lugar).
export function huecosSesion(foco, { minutos = 60, semanaConRunning = false, sinSaltos = false } = {}) {
  const def = HUECOS_FOCO[foco]
  if (!def) return null
  const n = cantidadFoco(minutos)
  const saltos = !!def.saltos && semanaConRunning && !sinSaltos
  const cupo = n - (saltos ? 1 : 0)
  if (def.solo) return [...(saltos ? [SALTO] : []), ...def.solo.slice(0, cupo)]
  const todos = [...def.abajo, ...def.arriba, COMPLEMENTO(1), COMPLEMENTO(2)]
  const quedan = new Set((def.recorte ?? ORDEN_RECORTE).slice(0, cupo))
  const orden = def.orden ?? ['ab1', 'ar1', 'ab2', 'ar2', 'ab3', 'co1', 'co2']
  return [...(saltos ? [SALTO] : []), ...orden.filter(c => quedan.has(c)).map(c => todos.find(x => x.clave === c))]
}

// ─── Lo que admite cada foco (de su composición en focos.js) ──────────────────────────────────────────────────
// Así la sesión real tiene, para las reglas de días seguidos (H1, H2, H7) y la tracción por día (H6), lo mismo que
// asignarFocos auditó: los mismos patrones pesados, los mismos músculos principales de arriba, el mismo tipo de
// tracción y carga en la espalda baja solo donde la composición la tiene.
export function admitidosFoco(foco, variante = 0) {
  const r = resumirSesion({ ids: composicionFoco(foco, variante) })
  return {
    pesados: r.piernasPesado,
    espaldaBaja: r.espaldaBaja,
    tipoTraccion: r.tiposEspalda[0] ?? null,
    arriba: new Set(Object.keys(r.categorias).filter(m => ARRIBA.includes(m))),
    traccion: r.traccion > 0,
    empuje: r.empuje > 0,
    soloArriba: !!FOCOS[foco]?.soloArriba,
  }
}

// ─── Pares ────────────────────────────────────────────────────────────────────────────────────────────────────
// Ejercicios de pie que piden mucha estabilidad de tronco: el press de hombros unilateral de pie y los remos
// inclinados sin apoyo (los de tracción con cargaEspaldaBaja). Pierna unilateral: búlgaras, zancadas, step-ups.
export const PIDEN_ESTABILIDAD = ['hom_06']
const pideEstabilidad = (e) => PIDEN_ESTABILIDAD.includes(e?.id) || (cargaEspaldaBaja(e) && tipoArriba(e)?.startsWith('traccion'))
const piernaUnilateral = (e) => e?.pattern === 'zancada'
// Par del plan: compatible en el registro (parCompatible) y sin pierna unilateral con uno de estabilidad.
export function parPlanOk(a, b) {
  if (!parCompatible(a, b)) return false
  return !((piernaUnilateral(a) && pideEstabilidad(b)) || (piernaUnilateral(b) && pideEstabilidad(a)))
}

// ─── Bloque de 6 semanas ──────────────────────────────────────────────────────────────────────────────────────
// bloque = { numero, inicio (lunes), ejercicios: { [clave]: { ids, huecos, series, principales, desde } },
// anterior: ejercicios del bloque anterior, heredados?: principales del bloque viejo (por plantilla) }.
// Semana del plan: desde el lunes de `inicioPlan` (data/plan.inicio; sin él, desde el inicio del bloque guardado o
// esta semana). Semanas 1-6 = bloque 1, 7-12 = bloque 2… El bloque viejo (principales por plantilla, sin
// `ejercicios`) se convierte: bloque nuevo con sus principales como `heredados` (se reusan si encajan en un foco).
export const semanaDelPlan = (lunes, inicioPlan) => (inicioPlan ? Math.max(0, Math.floor(daysBetween(mondayOf(inicioPlan), lunes) / 7)) + 1 : null)
export function bloqueDeLaSemana(bloque, lunes, inicioPlan = null) {
  const nuevoFormato = !!bloque?.ejercicios
  const base = inicioPlan ? mondayOf(inicioPlan) : (nuevoFormato ? bloque.inicio : null) ?? lunes
  const semanas = Math.max(0, Math.floor(daysBetween(base, lunes) / 7))
  const numero = Math.floor(semanas / SEMANAS_BLOQUE) + 1
  const inicio = addDays(base, (numero - 1) * SEMANAS_BLOQUE * 7)
  if (!nuevoFormato) {
    const heredados = [...new Set(Object.values(bloque?.principales ?? {}).flat().filter(Boolean))]
    return { numero, inicio, ejercicios: {}, anterior: null, ...(heredados.length ? { heredados } : {}) }
  }
  if ((bloque.numero ?? 1) >= numero) return bloque.inicio === inicio || inicioPlan == null ? bloque : { ...bloque, numero, inicio }
  return { numero, inicio, ejercicios: {}, anterior: bloque.ejercicios ?? {} }
}
// Clave del foco en el bloque: foco + principal ('A·A', 'C·B'); el que se repite en la semana (D, S1), con #2.
// La versión con máquinas se guarda aparte (·M).
export const claveFoco = (foco, principal = null, variante = 0, maquinas = false) => `${foco}${principal ? '·' + principal : ''}${variante > 0 ? '#' + (variante + 1) : ''}${maquinas ? '·M' : ''}`
const focoDeClave = (k) => k.split('·')[0].split('#')[0]
const esMaquinas = (k) => k.endsWith('·M')

// ─── elegirEjerciciosFoco ─────────────────────────────────────────────────────────────────────────────────────
// → { foco, clave, ids, series: { [id]: n }, principales, nombre, pares: [[id, id]], huecos: { [clave]: id },
//     bloque, avisos }
export function elegirEjerciciosFoco({
  foco, extras = [], extrasIds = [], principal = null, variante = 0, minutos = 60, prioridades = [], evitarEspalda = false,
  neverIds = null, conMaquinas = false, semanaConRunning = false, sinSaltos = false, workouts = [], bloque = null, lunes = null,
  usadosEnLaSemana = [], sinFondos = false, intento = 0, preferir = [], proteger = [], principalesFijos = null,
} = {}) {
  const huecos = huecosSesion(foco, { minutos, semanaConRunning, sinSaltos })
  if (!huecos) return null
  const adm = admitidosFoco(foco, variante)
  const excluidos = excludedIds(neverIds, evitarEspalda) ?? new Set()
  const usados = new Set(usadosEnLaSemana)
  const ref = lunes ? addDays(lunes, -1) : null
  const clave = claveFoco(foco, principal, variante, conMaquinas)
  const avisos = []

  // ¿Puede ir en esta sesión? (sin mirar el hueco)
  const admitido = (e, musculoExtra = null) => {
    if (!e || excluidos.has(e.id)) return false
    const patron = patronPiernas(e)
    if ((patron === 'cadera' || patron === 'rodilla') && pesado(e) && !adm.pesados.includes(patron)) return false
    if (!trabajaSuCategoria(e)) return false
    if (sinFondos && e.muscle === 'Tríceps' && tipoArriba(e) === 'empuje') return false
    if (cargaEspaldaBaja(e) && (!adm.espaldaBaja || tipoArriba(e)?.startsWith('traccion'))) return false
    if (ARRIBA.includes(e.muscle) && !adm.arriba.has(e.muscle) && e.muscle !== musculoExtra) return false
    if (e.muscle === 'Espalda' && tipoArriba(e) && tipoArriba(e) !== adm.tipoTraccion) return false
    if (adm.soloArriba && (patron || e.pattern === 'salto')) return false
    if (!adm.traccion && !adm.empuje && tipoArriba(e) === 'empuje') return false // sin tracción ni empuje en el foco (D, CN): nada de empuje (fondos)
    return true
  }
  const esDelHueco = (e, hueco) => {
    if (hueco.rol === 'salto') return e.tipo === 'pliometria'
    if (!isStrengthExercise(e) || !hueco.patterns.includes(e.pattern)) return false
    if (hueco.muscles && !hueco.muscles.includes(e.muscle)) return false
    if (hueco.principal && hueco.rol === 'abajo' && !pesado(e)) return false
    return true
  }
  const esTraccionHueco = (hueco) => hueco.patterns.some(p => p.startsWith('traccion'))
  // Equipo: principales y saltos, solo básico; tracción, básico primero y si no alcanza, cualquiera (no hay
  // tracción vertical básica); accesorios, básico (con conMaquinas, primero los de máquina).
  const porEquipo = (lista, hueco) => {
    const basicos = lista.filter(e => isBasicEquip(e.equip))
    if (esTraccionHueco(hueco)) return basicos.length ? basicos : lista
    // Con los básicos de arriba ya usados en la semana, otro antes que dejar el día sin parte de arriba (H3).
    if (hueco.principal && hueco.rol === 'arriba' && !basicos.length) return lista
    if (hueco.principal || hueco.rol === 'salto') return basicos
    if (conMaquinas) { const maq = lista.filter(e => !isBasicEquip(e.equip)); return maq.length ? maq : lista }
    return basicos
  }
  // Principal: nivel, historial y, a igualdad, el más específico (la goblet, de cuádriceps, antes que la sumo, que
  // reparte con el glúteo).
  const cuantosPrincipales = (e) => EXERCISE_METADATA[e.id]?.principales?.length ?? 1
  const ordenPrincipal = (a, b) => (LEVEL_RANK[a.level] - LEVEL_RANK[b.level]) ||
    (historyScore(workouts, b.id, ref) - historyScore(workouts, a.id, ref)) || (cuantosPrincipales(a) - cuantosPrincipales(b)) || (a.id < b.id ? -1 : 1)
  const ordenAccesorio = (a, b) => ((seriesSemana[grupoDe(a.muscle)] ?? 0) - (seriesSemana[grupoDe(b.muscle)] ?? 0)) ||
    (historyScore(workouts, b.id, ref) - historyScore(workouts, a.id, ref)) ||
    (NIVEL_ACCESORIO[a.level] - NIVEL_ACCESORIO[b.level]) || (a.id < b.id ? -1 : 1)

  // Ejercicios anteriores (del bloque anterior, para no repetir accesorios) y guardados (este bloque).
  const mismo = (k) => focoDeClave(k) === foco && esMaquinas(k) === !!conMaquinas
  const guardado = bloque?.ejercicios?.[clave] ?? Object.entries(bloque?.ejercicios ?? {})
    .find(([k, v]) => mismo(k) && !v.ids.some(id => usados.has(id)))?.[1] ?? null
  const anterior = bloque?.anterior?.[clave] ?? Object.entries(bloque?.anterior ?? {}).find(([k]) => mismo(k))?.[1] ?? null
  const accesoriosAnteriores = new Set(Object.values(bloque?.anterior ?? {}).flatMap(v => Object.entries(v.huecos ?? {})
    .filter(([c]) => !(v.principalesHuecos ?? []).includes(c)).map(([, id]) => id)))

  const preferidos = new Set(preferir)
  const protegidos = new Set(proteger)
  const elegido = new Map() // clave de hueco → ejercicio
  const sesionIds = () => new Set([...elegido.values()].map(e => e.id))
  const patronesAbajo = () => new Set([...elegido.entries()].filter(([c]) => c.startsWith('ab')).map(([, e]) => e.pattern))
  const companero = (c) => { const p = paresDe(HUECOS_FOCO[foco]).find(x => x.includes(c)); return p ? elegido.get(p[0] === c ? p[1] : p[0]) : null }
  const libre = (e) => !usados.has(e.id) && !sesionIds().has(e.id)

  const candidatos = (hueco, { evitarAnteriores = false } = {}) => {
    let lista = CATALOG.filter(e => esDelHueco(e, hueco) && admitido(e) && libre(e))
    if (hueco.rol === 'abajo' || (hueco.rol === 'arriba' && !adm.soloArriba)) {
      if (hueco.rol === 'abajo' && hueco.patterns !== CORE) {
        const vistos = patronesAbajo()
        const distintos = lista.filter(e => !vistos.has(e.pattern))
        if (distintos.length) lista = distintos
      }
    } else if (adm.soloArriba && hueco.patterns === CORE) {
      const vistos = new Set([...elegido.values()].map(e => e.pattern))
      const distintos = lista.filter(e => !vistos.has(e.pattern))
      if (distintos.length) lista = distintos
    }
    lista = porEquipo(lista, hueco)
    if (evitarAnteriores) { const nuevos = lista.filter(e => !accesoriosAnteriores.has(e.id)); if (nuevos.length) lista = nuevos }
    lista.sort(hueco.principal ? ordenPrincipal : ordenAccesorio)
    // Accesorios de abajo: primero los livianos (los pesados quedan para cambiar un principal estancado).
    if (!hueco.principal && hueco.rol === 'abajo') lista = [...lista.filter(e => !pesado(e)), ...lista.filter(e => pesado(e))]
    // En un hueco que no es de empuje (tríceps), los que cuentan como empuje (fondos) van al final: tracción ≥ empuje.
    if (!hueco.principal && !hueco.patterns.some(p => p.startsWith('empuje_') || p === 'aperturas')) lista = [...lista.filter(e => tipoArriba(e) !== 'empuje'), ...lista.filter(e => tipoArriba(e) === 'empuje')]
    if (!hueco.principal && preferidos.size) lista = [...lista.filter(e => preferidos.has(grupoDe(e.muscle))), ...lista.filter(e => !preferidos.has(grupoDe(e.muscle)))]
    else if (!hueco.principal && hueco.patterns.includes('curl_femoral') && hueco.patterns[0] !== 'curl_femoral') lista = [...lista.filter(e => e.pattern !== 'curl_femoral'), ...lista.filter(e => e.pattern === 'curl_femoral')]
    // Preferir los que forman par con el compañero ya elegido.
    const comp = companero(hueco.clave)
    if (comp) lista = [...lista.filter(e => parPlanOk(e, comp)), ...lista.filter(e => !parPlanOk(e, comp))]
    return lista
  }
  const rotar = (lista, k) => (lista.length && k ? [...lista.slice(k % lista.length), ...lista.slice(0, k % lista.length)] : lista)

  // Complemento: el menor con menos series en la semana (gemelos primero con running si no van 2 veces).
  const seriesSemana = {}
  for (const id of usados) { const e = byId(id); if (e) seriesSemana[grupoDe(e.muscle)] = (seriesSemana[grupoDe(e.muscle)] ?? 0) + SERIES_BASE }
  const vecesGemelos = [...usados].filter(id => byId(id)?.muscle === 'Gemelos').length
  const menoresAdmitidos = MENORES.filter(m => (['Bíceps', 'Tríceps'].includes(m) ? adm.arriba.has(m) : m === 'Core' || !adm.soloArriba))
  const candidatosComplemento = () => {
    const enSesion = new Set([...elegido.values()].map(e => grupoDe(e.muscle)))
    const orden = [...menoresAdmitidos].sort((a, b) => {
      if (semanaConRunning && vecesGemelos < 2) { if (a === 'Gemelos') return -1; if (b === 'Gemelos') return 1 }
      return (enSesion.has(a) - enSesion.has(b)) || ((seriesSemana[a] ?? 0) - (seriesSemana[b] ?? 0)) || (MENORES.indexOf(a) - MENORES.indexOf(b))
    })
    const comp = companero('co1')
    for (const m of orden) {
      let lista = CATALOG.filter(e => isStrengthExercise(e) && grupoDe(e.muscle) === m && e.pattern !== 'salto' && admitido(e) && libre(e))
      if (!['Bíceps', 'Tríceps'].includes(m) && lista.some(e => !tipoArriba(e) || tipoArriba(e) !== 'empuje')) lista = lista.filter(e => tipoArriba(e) !== 'empuje')
      lista = porEquipo(lista, { rol: 'complemento', patterns: [] }).sort(ordenAccesorio)
      if (!guardado && bloque?.anterior) { const nuevos = lista.filter(e => !accesoriosAnteriores.has(e.id)); if (nuevos.length) lista = nuevos }
      if (comp) lista = [...lista.filter(e => parPlanOk(e, comp)), ...lista.filter(e => !parPlanOk(e, comp))]
      if (lista.length) return lista
    }
    return []
  }

  // Principal: el guardado o el del bloque anterior, si sigue pasando los filtros y no está estancado; si no, el
  // mejor (nivel, historial, id) que no sea el estancado.
  const estancado = (id, desde) => !!lunes && sinMejora(workouts, id, desde ?? null, lunes)
  // Lo guardado en el bloque se reusa tal cual (también lo que pusieron los extras) mientras pase los filtros.
  const reusable = (e) => !!e && !excluidos.has(e.id) && libre(e) && admitido(e, e.muscle)
  const elegirHueco = (hueco) => {
    if (hueco.rol === 'complemento') {
      const g = byId(guardado?.huecos?.[hueco.clave])
      if (reusable(g)) return g
      const lista = candidatosComplemento()
      return rotar(lista, intento)[0] ?? null
    }
    if (!hueco.principal) { const g = byId(guardado?.huecos?.[hueco.clave]); if (reusable(g)) return g }
    // Principal fijado (versión con máquinas: los mismos principales que la básica).
    if (hueco.principal && principalesFijos?.[hueco.clave]) { const f = byId(principalesFijos[hueco.clave]); if (f && !excluidos.has(f.id) && !sesionIds().has(f.id)) return f }
    // Bloque viejo convertido: un principal heredado que encaja en el hueco.
    if (hueco.principal && !guardado && !anterior && bloque?.heredados?.length) {
      const h0 = bloque.heredados.map(byId).find(e => e && esDelHueco(e, hueco) && admitido(e) && libre(e) && !estancado(e.id, null))
      if (h0) return h0
    }
    const previoId = guardado?.huecos?.[hueco.clave] ?? (hueco.principal ? anterior?.huecos?.[hueco.clave] : null)
    const previo = previoId ? byId(previoId) : null
    const desde = guardado?.desde?.[previoId] ?? (guardado ? bloque?.inicio : anterior ? bloque?.anterior?.inicio ?? null : null)
    const vale = previo && esDelHueco(previo, hueco) && admitido(previo) && libre(previo)
    if (vale && !(hueco.principal && estancado(previoId, desde))) return previo
    const lista = candidatos(hueco, { evitarAnteriores: !guardado && !hueco.principal }).filter(e => e.id !== previoId)
    const nuevo = rotar(lista, hueco.principal ? 0 : intento)[0] ?? null
    if (previo && hueco.principal && vale) {
      // Estancado: cambia por otro principal; si no hay otro libre en la semana, sigue el mismo.
      avisos.push(nuevo ? `${previo.name}: sin mejora en las últimas sesiones, cambia por ${nuevo.name}.` : `${previo.name}: sin mejora en las últimas sesiones, pero no hay otro principal libre: sigue.`)
      return nuevo ?? previo
    }
    return nuevo
  }

  // Orden de elección: principales primero, después accesorios en el orden de los pares.
  const ordenEleccion = [...huecos].sort((a, b) => (b.principal ? 1 : 0) - (a.principal ? 1 : 0))
  for (const hueco of ordenEleccion) {
    const e = elegirHueco(hueco)
    if (e) elegido.set(hueco.clave, e)
  }
  // Ejercicios sumados por un extra (sin lugar) que ya estaban en el bloque.
  for (const [c, id] of Object.entries(guardado?.huecos ?? {})) {
    if (!c.startsWith('ex') || elegido.has(c) || !reusable(byId(id))) continue
    elegido.set(c, byId(id))
    huecos.push(h('extra', c, []))
  }

  // Extras de prioridad: reemplazan al complemento, si no a un accesorio de arriba, si no a uno de abajo; el
  // reemplazo tiene que dejar la sesión con abajo y arriba, con tracción si el foco la lleva y tracción ≥ empuje (salvo
  // la diferencia que asignarFocos ya auditó con este extra: H6 es de la semana, no de la sesión).
  const enZona = (e, z) => (ZONAS[z]?.grupos ?? []).includes(e.muscle)
  const auditada = resumirSesion({ ids: [...composicionFoco(foco, variante), ...extrasIds] })
  const empujeDeMas = Math.max(0, auditada.empuje - auditada.traccion)
  const musculoPista = new Map(extrasIds.map(id => byId(id)).filter(Boolean).map(e => [Object.keys(ZONAS).find(z => enZona(e, z)), e.muscle]))
  const sesionOk = (mapa) => {
    const lista = [...mapa.values()]
    const r = resumirSesion({ ids: lista.map(e => e.id) })
    if (!adm.soloArriba && !r.abajo) return false
    if (!r.arriba) return false
    if (adm.traccion && r.traccion === 0) return false
    return r.empuje - r.traccion <= empujeDeMas
  }
  // La pista (extrasIds de asignarFocos) es el músculo que asignarFocos ya auditó: se admite aunque no sea del foco.
  const opcionesZona = (musculos, pista = null) => CATALOG.filter(e => isStrengthExercise(e) && musculos.includes(e.muscle) && e.pattern !== 'salto' &&
    admitido(e, pista) && libre(e) && !cargaEspaldaBaja(e))
  for (const z of extras) {
    const yaEsta = [...elegido.values()].some(e => enZona(e, z))
    if (yaEsta) continue // la zona ya está en la sesión (por ejemplo, la guardada en el bloque)
    const pista = musculoPista.get(z)
    let opciones = pista ? opcionesZona([pista], pista) : []
    if (!opciones.length) opciones = opcionesZona(ZONAS[z]?.grupos ?? [])
    const ordenadas = porEquipo(opciones, { rol: 'complemento', patterns: [] }).sort((a, b) =>
      ((tipoArriba(a) === 'empuje') - (tipoArriba(b) === 'empuje')) || ordenAccesorio(a, b))
    if (yaEsta && !ordenadas.length) continue
    // Complemento; después accesorios de arriba y de abajo, primero los de músculos menores (un mayor puede ser el
    // único de la semana, H4).
    const accesorios = [...elegido.keys()].filter(c => !c.startsWith('co') && c !== 'salto' && !huecos.find(x => x.clave === c)?.principal)
      .sort((a, b) => (a.startsWith('ab') - b.startsWith('ab')))
    const esMayor = (c) => MAYORES.includes(elegido.get(c).muscle)
    const objetivos = [
      ...[...elegido.keys()].filter(c => c.startsWith('co')),
      ...accesorios.filter(c => !esMayor(c)),
      ...accesorios.filter(esMayor),
    ]
    let hecho = false
    for (const c of objetivos.filter(x => !protegidos.has(grupoDe(elegido.get(x).muscle)))) {
      for (const e of ordenadas) {
        const prueba = new Map(elegido)
        prueba.set(c, e)
        if (sesionOk(prueba)) { elegido.set(c, e); hecho = true; break }
      }
      if (hecho) break
    }
    // Sin lugar (todo lo que se podía cambiar está protegido): se suma como un ejercicio más.
    if (!hecho && !yaEsta && protegidos.size) {
      const e = ordenadas.find(x => sesionOk(new Map([...elegido, ['ex' + z, x]])))
      if (e) { elegido.set('ex' + z, e); huecos.push(h('extra', 'ex' + z, [])); hecho = true; avisos.push(`Se sumó un ejercicio de ${ZONAS[z]?.label ?? z} (prioridad) sin lugar en la sesión.`) }
    }
    if (!hecho && !yaEsta) avisos.push(`No entró un ejercicio extra de ${ZONAS[z]?.label ?? z}.`)
  }

  // Series: 3; con 75 o 90 minutos, 4 en el principal de abajo y en los de zonas prioritarias. Tracción ≥ empuje.
  const larga = (Number(minutos) || 0) >= MINUTOS_SERIES_LARGA
  const prioritarios = new Set((prioridades ?? []).flatMap(z => ZONAS[z]?.grupos ?? []))
  const series = {}
  for (const [c, e] of elegido) {
    const principalAbajo = c === 'ab1' && huecos.find(x => x.clave === c)?.principal
    // Un empuje en un día sin tracción queda en 3: lo compensa la tracción de otro día (H6).
    const empujeSolo = !adm.traccion && tipoArriba(e) === 'empuje'
    series[e.id] = larga && (principalAbajo || prioritarios.has(e.muscle)) && e.tipo !== 'pliometria' && !empujeSolo ? SERIES_LARGA : SERIES_BASE
  }
  const sumar = (tipo) => [...elegido.values()].filter(e => (tipo === 'empuje' ? tipoArriba(e) === 'empuje' : tipoArriba(e)?.startsWith('traccion'))).reduce((a, e) => a + series[e.id], 0)
  for (const e of [...elegido.values()].filter(x => tipoArriba(x)?.startsWith('traccion'))) {
    if (sumar('traccion') >= sumar('empuje')) break
    series[e.id] = SERIES_LARGA
  }
  if (adm.traccion && sumar('empuje') > sumar('traccion')) avisos.push('La sesión tiene más series de empuje que de tracción.')

  // Pares y orden: saltos sueltos al principio; los pares en orden; los sueltos después.
  const def = HUECOS_FOCO[foco]
  const planPares = paresDe(def)
  const pares = []
  const enPar = new Set()
  for (const [x, y] of planPares) {
    const a = elegido.get(x)
    const b = elegido.get(y)
    if (a && b && parPlanOk(a, b)) { pares.push([a.id, b.id]); enPar.add(x); enPar.add(y) }
  }
  // Si un par del plan no es compatible, se cruza con el otro (abajo 1 ↔ arriba 2, abajo 2 ↔ arriba 1).
  if (!def.solo && pares.length < 2) {
    const [a1, r1, a2, r2] = ['ab1', 'ar1', 'ab2', 'ar2'].map(c => elegido.get(c))
    if (a1 && r1 && a2 && r2 && !enPar.has('ab1') && !enPar.has('ab2') && parPlanOk(a1, r2) && parPlanOk(a2, r1)) {
      pares.unshift([a1.id, r2.id], [a2.id, r1.id]);
      ['ab1', 'ar1', 'ab2', 'ar2'].forEach(c => enPar.add(c))
    }
  }
  const ordenHuecos = huecos.map(x => x.clave).filter(c => elegido.has(c))
  const saltos = ordenHuecos.filter(c => c === 'salto').map(c => elegido.get(c).id)
  const sueltos = ordenHuecos.filter(c => c !== 'salto' && !enPar.has(c)).map(c => elegido.get(c).id)
  const ids = [...saltos, ...pares.flat(), ...sueltos]

  const principalesHuecos = huecos.filter(x => x.principal && elegido.has(x.clave)).map(x => x.clave)
  const principales = principalesHuecos.map(c => elegido.get(c).id)
  const huecosIds = Object.fromEntries([...elegido.entries()].map(([c, e]) => [c, e.id]))
  const desde = Object.fromEntries(principales.map(id => [id, guardado?.desde?.[id] && guardado.huecos && Object.values(guardado.huecos).includes(id) ? guardado.desde[id] : (lunes ?? bloque?.inicio ?? null)]))
  const entrada = { ids, huecos: huecosIds, series, principales, principalesHuecos, desde }
  const nuevoBloque = bloque ? { ...bloque, ejercicios: { ...(bloque.ejercicios ?? {}), [clave]: entrada } } : null

  // Nombre: el de focos.js (nombreFoco); FA y FB, de su composición.
  const nombre = nombreFoco(foco, variante) ?? nombreSesion(ids.map(id => ({ exerciseId: id, muscle: byId(id)?.muscle, sets: Array(series[id]).fill({}) })))
  return { foco, clave, ids, series, principales, nombre, pares, huecos: huecosIds, bloque: nuevoBloque, avisos }
}

// ─── elegirEjerciciosSemana ───────────────────────────────────────────────────────────────────────────────────
// asignacion: la de asignarFocos. dias / hechos / diaAnterior: como en asignarFocos (para auditar). Arma las sesiones
// en orden de fecha sin repetir ejercicios; los guardados del bloque se reservan primero. Audita la semana real y,
// si queda alguna violación dura, prueba otros accesorios (intento) en los días con problemas.
// → { sesiones: [{ fecha, foco, principal, ...elegirEjerciciosFoco }], bloque, auditoria, avisos }
export function elegirEjerciciosSemana({
  asignacion = [], dias = [], hechos = [], diaAnterior = null, prioridades = [], limitadas = [], minutos = 60, evitarEspalda = false,
  neverIds = null, conMaquinas = false, workouts = [], bloque = null, lunes = null, inicio = null, principalesPorFecha = null,
  intentosMax = 6, basicas = [],
} = {}) {
  const semanaConRunning = dias.some(d => d.tipo === 'running' || d.tipo === 'running_largo')
  const plan = asignacion.filter(a => a.foco).sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
  const bloqueSemana = lunes ? bloqueDeLaSemana(bloque, lunes, inicio) : bloque
  // Ejercicios ya hechos esta semana (sesiones de fuerza de hechos): no se repiten en los días que faltan.
  const idsHechos = (hechos ?? []).flatMap(h => (Array.isArray(h?.sesiones) ? h.sesiones : [h]))
    .flatMap(w => (w?.exercises ?? []).map(e => e.exerciseId).filter(Boolean))
  const claveDe = (a) => claveFoco(a.foco, a.principal, a.variante, conMaquinas)
  // Con FAP y sesiones cortas, los saltos ocuparían el lugar del único ejercicio de isquios de la semana (FB).
  const sinSaltos = plan.some(a => a.foco === 'FAP') && cantidadFoco(minutos) <= 5
  // Sin margen de tracción en la semana (días sin espalda), un ejercicio de tríceps que empuja (fondos) dejaría más
  // empuje que tracción (H6).
  const balance = (r) => r.traccion - r.empuje
  const margen = (hechos ?? []).reduce((acc, x) => acc + balance(resumirSesion(Array.isArray(x?.sesiones) ? x.sesiones : [x])), 0) +
    plan.reduce((acc, a) => acc + balance(resumirSesion({ ids: [...composicionFoco(a.foco, a.variante ?? 0), ...(a.extrasIds ?? [])] })), 0)
  const sinFondos = margen < SERIES_BASE
  // Zonas prioritarias que la composición del foco promete: una sesión corta puede dejarlas afuera.
  const prometidas = (a) => (prioridades ?? []).filter(z => zonaEn(z, resumirSesion({ ids: composicionFoco(a.foco, a.variante ?? 0) })))

  const armar = (intentos, preferir = [], proteger = [], cumplir = false) => {
    let b = bloqueSemana
    const reservados = new Set(plan.flatMap(a => b?.ejercicios?.[claveDe(a)]?.ids ?? []))
    const usados = [...idsHechos]
    const sesiones = plan.map((a, i) => {
      const propio = new Set(b?.ejercicios?.[claveDe(a)]?.ids ?? [])
      const r = elegirEjerciciosFoco({
        foco: a.foco, extras: [...new Set([...(a.extras ?? []), ...(cumplir ? prometidas(a) : [])])], extrasIds: a.extrasIds ?? [], principal: a.principal, variante: a.variante ?? 0,
        minutos, prioridades, evitarEspalda, conMaquinas, semanaConRunning, sinSaltos, sinFondos, workouts, bloque: b, lunes,
        // Reservar también las versiones básicas de otros días para no repetir al alternar equipo.
        neverIds: [...(neverIds ?? []), ...basicas.filter(x => x.fecha !== a.fecha).flatMap(x => x.ids)],
        usadosEnLaSemana: [...usados, ...[...reservados].filter(id => !propio.has(id))], intento: intentos[i] ?? 0, preferir, proteger,
        principalesFijos: principalesPorFecha?.[a.fecha] ?? null,
      })
      usados.push(...r.ids)
      b = r.bloque ?? b
      return { fecha: a.fecha, principal: a.principal, ...r }
    })
    const porFecha = new Map(sesiones.map(s => [s.fecha, s]))
    const diasAuditar = semanaParaAuditarReal({ dias, hechos, sesiones: porFecha })
    const auditoria = auditarSemana({ dias: diasAuditar, prioridades, limitadas, diaAnterior })
    return { sesiones, bloque: b, auditoria }
  }

  let intentos = plan.map(() => 0)
  let mejor = armar(intentos)
  // Reintentos: si faltan mayores o zonas (H4, H5), se prefieren (vuelta 1) y después también se protegen de los
  // extras (los que faltan se acumulan entre vueltas); si no, otros accesorios (intento) en los días con problemas.
  let ultimo = mejor
  const faltan = new Set()
  for (let vuelta = 1; vuelta < intentosMax && mejor.auditoria.duras.length; vuelta++) {
    const conProblema = new Set(ultimo.auditoria.duras.map(x => x.dia))
    const nuevos = faltantes(ultimo.auditoria)
    nuevos.forEach(m => faltan.add(m))
    const porMusculos = nuevos.length > 0 && vuelta < intentosMax - 1
    intentos = plan.map((a, i) => (porMusculos ? 0 : conProblema.has(a.fecha) || conProblema.has(null) ? vuelta : intentos[i]))
    ultimo = armar(intentos, [...faltan], vuelta >= 2 ? [...faltan] : [])
    if (ultimo.auditoria.duras.length < mejor.auditoria.duras.length) mejor = ultimo
  }
  // Sigue faltando una prioridad: se suma en los días cuyo foco la lleva (los minutos la dejaron afuera).
  for (let vuelta = 0; vuelta < 3 && mejor.auditoria.duras.some(x => x.codigo === 'H5'); vuelta++) {
    ultimo = armar(plan.map(() => 0), [...faltan], vuelta ? [...faltan] : [], true)
    faltantes(ultimo.auditoria).forEach(m => faltan.add(m))
    if (ultimo.auditoria.duras.length < mejor.auditoria.duras.length) mejor = ultimo
  }
  return { ...mejor, avisos: mejor.sesiones.flatMap(s => s.avisos.map(t => `${s.fecha}: ${t}`)) }
}

// Músculos que faltan según el auditor (H4: mayores; H5: grupos de la zona prioritaria) para preferirlos al reintentar.
function faltantes(auditoria) {
  const out = new Set()
  for (const x of auditoria.duras) {
    if (x.codigo === 'H4') { const m = MAYORES.find(y => x.detalle.startsWith(y)); if (m) out.add(m) }
    if (x.codigo === 'H5') { const z = Object.values(ZONAS).find(y => x.detalle.startsWith(y.label)); for (const g of z?.grupos ?? []) out.add(grupoDe(g)) }
  }
  return [...out]
}

// Días para el auditor con las sesiones reales (ids y series) y lo hecho.
export function semanaParaAuditarReal({ dias = [], hechos = [], sesiones = new Map() }) {
  const porFecha = new Map()
  for (const x of hechos) {
    const f = x?.fecha ?? x?.date
    if (f) porFecha.set(f, [...(porFecha.get(f) ?? []), ...(Array.isArray(x.sesiones) ? x.sesiones : [x])])
  }
  const fechas = [...new Set([...dias.map(d => d.fecha), ...porFecha.keys(), ...sesiones.keys()])].sort()
  return fechas.map(fecha => {
    const d = dias.find(x => x.fecha === fecha) ?? { fecha, tipo: 'gimnasio' }
    const s = sesiones.get(fecha)
    const plan = s ? [{ planificada: true, ejercicios: s.ids.map(id => ({ id, series: s.series[id] })) }] : []
    return { fecha, tipo: d.tipo, soloArriba: s ? FOCOS[s.foco].soloArriba : undefined, sesiones: [...(porFecha.get(fecha) ?? []), ...plan] }
  })
}
