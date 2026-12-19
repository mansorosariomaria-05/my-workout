// Focos de la semana: qué trabaja cada día de gimnasio (A, B, C, D, S1, S2, FA, FB y A, B, C sin espalda) y asignarFocos, que los ubica en los
// días de gimnasio que faltan sin romper ninguna regla dura del auditor (auditor.js). Funciones puras. Lo usa
// construirSemana (semanasPlan.js) para armar la semana del plan. Ver LOGICA_TECNICA.md, "Focos de la semana".
import { addDays } from '../weeks.js'
import { nombreSesion } from '../sessionName.js'
import { auditarSemana, conflictosPar, conResumen, ESPALDA_MAX_SEGUIDOS, GRAVEDAD_BLANDA } from './auditor.js'
import { ejercicio, resumirSesion, zonaEn, ZONAS, zonaLabel, SERIES_PLAN } from './musculos.js'

// composiciones: ejercicios representativos del foco (ids del catálogo, SERIES_PLAN series cada uno) con los que el
// auditor evalúa una sesión planificada. Hay más de una cuando el foco puede repetirse en la semana (los reemplazos por
// D o S1), para no repetir ejercicios (H8). Los ids no se repiten entre focos que pueden caer en la misma semana
// (FA y FB solo van en semanas de 1 o 2 días, sin A, B ni C).
export const FOCOS = {
  A: {
    key: 'A', label: 'Cadera (glúteos)', nombre: 'Glúteos y Pecho', patron: 'cadera', soloArriba: false,
    descripcion: 'Abajo: cadera pesado con principal de empuje de cadera. Arriba: pecho + remo.',
    composiciones: [['glut_01', 'pec_01', 'esp_04']],
  },
  B: {
    key: 'B', label: 'Rodilla (cuádriceps)', nombre: 'Cuádriceps y Hombros', patron: 'rodilla', soloArriba: false,
    descripcion: 'Abajo: rodilla pesado. Arriba: hombros + tracción vertical.',
    composiciones: [['cua_09', 'hom_01', 'esp_03']],
  },
  C: {
    key: 'C', label: 'Cadera (isquios + glúteos)', nombre: 'Isquios y Espalda', patron: 'cadera', soloArriba: false,
    descripcion: 'Abajo: cadera pesado con principal de bisagra o curl. Arriba: remo + bíceps/tríceps.',
    composiciones: [['isq_02', 'isq_06', 'glut_07', 'esp_05', 'bic_02', 'tri_02']],
  },
  D: {
    key: 'D', label: 'Liviano', nombre: 'Abductores y Brazos', patron: null, soloArriba: false,
    descripcion: 'Abajo: abductores, gemelos y core, sin piernas pesadas. Arriba: brazos + hombros.',
    composiciones: [
      ['abd_04', 'gem_03', 'abi_02', 'bic_03', 'tri_03', 'hom_03'],
      ['abd_03', 'gem_04', 'cor_01', 'tri_05', 'hom_06'], // segunda D: comparte hom_06 con el extra de hombros (H8 evita que vayan juntos)
    ],
  },
  S1: {
    key: 'S1', label: 'Solo arriba (espalda + pecho + core)', nombre: 'Espalda y Pecho', patron: null, soloArriba: true,
    descripcion: 'Espalda + pecho + core, sin piernas.',
    composiciones: [['esp_01', 'pec_02', 'cor_05'], ['esp_02', 'pec_03', 'cor_02']],
  },
  S2: {
    key: 'S2', label: 'Solo arriba (hombros + brazos + espalda + core)', nombre: 'Hombros y Brazos', patron: null, soloArriba: true,
    descripcion: 'Hombros + brazos + espalda + core, sin piernas.',
    composiciones: [['hom_05', 'bic_04', 'tri_04', 'esp_06', 'cor_06']],
  },
  FA: {
    key: 'FA', label: 'Cuerpo completo: cadera + tracción', nombre: null, patron: 'cadera', soloArriba: false,
    descripcion: 'Cuerpo completo: cadera pesado y rodilla liviano; arriba tracción (principal) + empuje de hombros.',
    composiciones: [['glut_01', 'cua_07', 'esp_04', 'hom_01']],
  },
  // A, B y C sin espalda (SIN_ESPALDA): para no poner la espalda como principal en días seguidos. B tiene dos: con hombros
  // y con pecho (si el día anterior ya llevó hombros). El core que ocupa el lugar de la tracción no va en la composición:
  // haría ganar a estas versiones en las semanas donde el original alcanza.
  AN: {
    key: 'AN', label: 'Cadera (glúteos), sin espalda', nombre: 'Glúteos y Pecho', patron: 'cadera', soloArriba: false,
    descripcion: 'Abajo: cadera pesado con principal de empuje de cadera. Arriba: pecho. Core en lugar del remo.',
    composiciones: [['glut_01', 'pec_01']],
  },
  BN: {
    key: 'BN', label: 'Rodilla (cuádriceps), sin espalda', nombre: 'Cuádriceps y Hombros', patron: 'rodilla', soloArriba: false,
    descripcion: 'Abajo: rodilla pesado. Arriba: hombros. Core en lugar de la tracción.',
    composiciones: [['cua_09', 'hom_01']],
  },
  BP: {
    key: 'BP', label: 'Rodilla (cuádriceps) con pecho, sin espalda', nombre: 'Cuádriceps y Pecho', patron: 'rodilla', soloArriba: false,
    descripcion: 'Abajo: rodilla pesado. Arriba: pecho. Core en lugar de la tracción.',
    composiciones: [['cua_09', 'pec_02']],
  },
  // BN con hombros sin empuje: solo con prioridad de pecho (con dos días de pecho y un press de hombros habría más empuje
  // que tracción). Mismo criterio que FAP.
  BL: {
    key: 'BL', label: 'Rodilla (cuádriceps) con hombros sin empuje, sin espalda', nombre: 'Cuádriceps y Hombros', patron: 'rodilla', soloArriba: false,
    descripcion: 'Abajo: rodilla pesado. Arriba: elevaciones laterales o vuelo posterior. Core en lugar de la tracción.',
    composiciones: [['cua_09', 'hom_02']],
  },
  CN: {
    key: 'CN', label: 'Cadera (isquios + glúteos), sin espalda', nombre: 'Isquios y Brazos', patron: 'cadera', soloArriba: false,
    descripcion: 'Abajo: cadera pesado con principal de bisagra o curl. Arriba: bíceps + tríceps.',
    composiciones: [['isq_02', 'isq_06', 'glut_07', 'bic_02', 'tri_02']],
  },
  // FA con pecho: solo con prioridad de pecho (FA no lo lleva y sumarle un press dejaría más empuje que tracción). Los
  // hombros van con un ejercicio que no empuja, así se mantienen H4 y H6.
  FAP: {
    key: 'FAP', label: 'Cuerpo completo: cadera + pecho', nombre: 'Glúteos y Pecho', patron: 'cadera', soloArriba: false,
    descripcion: 'Cuerpo completo: cadera pesado y rodilla liviano; arriba pecho + remo, y hombros sin empuje.',
    composiciones: [['glut_01', 'cua_07', 'esp_04', 'pec_02', 'hom_02']],
  },
  FB: {
    key: 'FB', label: 'Cuerpo completo: rodilla + empuje', nombre: null, patron: 'rodilla', soloArriba: false,
    descripcion: 'Cuerpo completo: rodilla pesado y cadera liviano; arriba empuje de pecho (principal) + una tracción.',
    composiciones: [['cua_09', 'isq_04', 'pec_01', 'esp_03']], // FA lleva los hombros (H4) y FB el pecho: sin H2 si van seguidos
  },
}
export const ORDEN_FOCOS = ['A', 'B', 'C', 'D', 'S1', 'S2', 'FA', 'FAP', 'FB', 'AN', 'BN', 'BP', 'BL', 'CN']
// Versiones sin espalda de cada foco. asignarFocos las prueba junto con el original.
export const SIN_ESPALDA = { A: ['AN'], B: ['BN', 'BP', 'BL'], C: ['CN'] }
const SOLO_CON_PECHO = ['BL']
const esSinEspalda = (k) => Object.values(SIN_ESPALDA).flat().includes(k)
const ordenDe = (k) => ORDEN_FOCOS.indexOf(k)
// Livianos para pegar al running largo (preferencia): sin piernas pesadas.
export const FOCOS_LIVIANOS = ['D', 'S1', 'S2']
// Reemplazos cuando no hay asignación válida.
export const REEMPLAZOS = ['D', 'S1']

// Ejercicios de una zona prioritaria que se suman a un día (extras), en orden de preferencia; se usa el primero que no
// esté ya en la semana y no rompa ninguna regla dura.
export const EXTRAS_ZONA = {
  gluteos: ['glut_08', 'glut_09'],
  piernas: ['adu_03', 'gem_05'],
  espalda: ['esp_07'],
  pecho: ['cruces-polea', 'pec_04'],
  hombros: ['hom_03', 'hom_06'], // vuelo posterior primero: no suma empuje (H6)
  brazos: ['tri_06', 'bic_01'], // sin fondos: suman empuje (H6)
  abdomen: ['cor_04', 'plancha-arrastre-mancuerna'],
}

// Composición del foco (variante = cuántas veces apareció antes en la semana).
export const composicionFoco = (key, variante = 0) => {
  const c = FOCOS[key]?.composiciones ?? [[]]
  return c[variante % c.length]
}

// Nombre de la sesión: el del foco; FA y FB, nombreSesion de su composición.
export function nombreFoco(key, variante = 0) {
  const f = FOCOS[key]
  if (!f) return null
  if (f.nombre) return f.nombre
  return nombreSesion(composicionFoco(key, variante).map(id => ({ exerciseId: id, muscle: ejercicio(id)?.muscle, sets: Array(SERIES_PLAN).fill({}) })))
}

// Focos según la cantidad total de días de gimnasio de la semana (hechos + los que faltan).
export function focosDeLaSemana(total, semanaNumero = 0) {
  const n = Math.max(0, Math.round(Number(total) || 0))
  if (n === 0) return []
  if (n === 1) return [Number(semanaNumero) % 2 === 1 ? 'FB' : 'FA']
  if (n === 2) return ['FA', 'FB']
  const base = ['A', 'B', 'C', 'D', 'S1', 'S2'].slice(0, Math.min(n, 6))
  return n > 6 ? [...base, ...Array(n - 6).fill('D')] : base
}

// Focos que puede cubrir un día ya hecho (por su resumen).
export function focosQueCubre(resumen) {
  if (!resumen?.fuerza) return []
  const out = []
  if (resumen.piernasPesado.includes('cadera')) out.push('A', 'C', 'FA')
  if (resumen.piernasPesado.includes('rodilla')) out.push('B', 'FB')
  if (!resumen.piernasPesado.length && resumen.abajo) out.push('D')
  if (resumen.arriba && !resumen.abajo) out.push('S1', 'S2')
  return out
}

const fechaDe = (h) => h?.fecha ?? h?.date ?? null
const sesionesDe = (h) => (Array.isArray(h?.sesiones) ? h.sesiones : [h])
const combinaciones = (lista, k) => {
  if (k === 0) return [[]]
  const out = []
  for (let i = 0; i <= lista.length - k; i++) for (const r of combinaciones(lista.slice(i + 1), k - 1)) out.push([lista[i], ...r])
  return out
}
const comparar = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i] ?? -1; const y = b[i] ?? -1; if (x !== y) return x < y ? -1 : 1 } return 0 }
const clave = (x) => `${x.codigo}|${x.dia}|${x.detalle}`

// Días para el auditor: la semana con las sesiones hechas y, en los días asignados, la sesión planificada del foco
// (composición + extras). asignacion: [{ fecha, foco, variante?, extras }].
export function semanaParaAuditar({ dias = [], hechos = [], asignacion = [] }) {
  const porFecha = new Map()
  for (const h of hechos) {
    const f = fechaDe(h)
    if (f) porFecha.set(f, [...(porFecha.get(f) ?? []), ...sesionesDe(h)])
  }
  const asig = new Map(asignacion.filter(a => a.foco).map(a => [a.fecha, a]))
  const fechas = [...new Set([...dias.map(d => d.fecha), ...porFecha.keys()])].sort()
  return fechas.map(fecha => {
    const d = dias.find(x => x.fecha === fecha) ?? { fecha, tipo: 'gimnasio' }
    const a = asig.get(fecha)
    const plan = a ? [{ planificada: true, ejercicios: [...composicionFoco(a.foco, a.variante ?? 0), ...(a.extrasIds ?? [])] }] : []
    return { fecha, tipo: d.tipo, soloArriba: a ? FOCOS[a.foco].soloArriba : undefined, sesiones: [...(porFecha.get(fecha) ?? []), ...plan] }
  })
}

// ─── asignarFocos ─────────────────────────────────────────────────────────────────────────────────────────────
// dias: la semana completa [{ fecha, tipo, pendiente? }]; los días de gimnasio sin entrenamiento hecho (y sin
// pendiente: false) son los que faltan. hechos: [{ fecha, sesiones }] o entrenamientos { date, exercises } de esta
// semana. diaAnterior / diaSiguiente: { fecha, sesiones } del domingo anterior y del lunes siguiente (si se conocen).
// limitadas: prioridades a las que esta semana no se les exige 2 días no seguidos (ver construirSemana).
// → { asignacion: [{ fecha, foco, nombre, extras, principal, soloArriba }] (los descansos sugeridos con foco null y
//     descansoSugerido: true), avisos: [texto] }
export function asignarFocos({ dias = [], hechos = [], diaAnterior = null, diaSiguiente = null, prioridades = [], limitadas = [], semanaNumero = 0 } = {}) {
  const zonas = [...new Set(prioridades ?? [])].filter(z => ZONAS[z])
  const semana = [...dias].sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
  const hechosPorFecha = new Map()
  for (const h of hechos ?? []) {
    const f = fechaDe(h)
    if (f) hechosPorFecha.set(f, [...(hechosPorFecha.get(f) ?? []), ...sesionesDe(h)])
  }
  const diasHechos = [...hechosPorFecha.entries()].map(([fecha, sesiones]) => ({ fecha, resumen: resumirSesion(sesiones) })).filter(d => d.resumen.fuerza)
  const pendientes = semana.filter(d => d.tipo === 'gimnasio' && d.pendiente !== false && !diasHechos.some(h => h.fecha === d.fecha)).map(d => d.fecha)
  const total = diasHechos.length + pendientes.length
  const avisos = []

  // Violaciones que ya están en lo hecho (no se pueden arreglar): no cuentan contra la asignación.
  const base = auditarSemana({ dias: semanaParaAuditar({ dias: semana, hechos }), prioridades: [], diaAnterior, diaSiguiente })
  const baseKeys = new Set(base.duras.filter(x => ['H1', 'H2', 'H7'].includes(x.codigo)).map(clave))

  const intentar = (fechasPlan, lista) => buscar({ semana, hechos, hechosPorFecha, diasHechos, fechasPlan, lista, zonas, limitadas, diaAnterior, diaSiguiente, baseKeys })

  const resolver = (fechasPlan) => {
    const totalAca = diasHechos.length + fechasPlan.length
    const lista = focosDeLaSemana(totalAca, semanaNumero)
    // Los hechos descuentan los focos que cubren (cada uno, uno).
    const faltantesPosibles = new Map()
    const cubrir = (i, resto) => {
      if (i === diasHechos.length) {
        const f = [...resto].sort((a, b) => ordenDe(a) - ordenDe(b))
        while (f.length < fechasPlan.length) f.push(f.length % 2 ? 'S1' : 'D')
        faltantesPosibles.set(f.join(','), f)
        return
      }
      const cubre = focosQueCubre(diasHechos[i].resumen).filter(k => resto.includes(k))
      if (!cubre.length) { cubrir(i + 1, resto); return }
      for (const k of cubre) { const r = [...resto]; r.splice(r.indexOf(k), 1); cubrir(i + 1, r) }
    }
    cubrir(0, lista)
    let mejor = null
    for (const f of faltantesPosibles.values()) {
      const r = intentar(fechasPlan, f)
      if (r && (!mejor || comparar(r.score, mejor.score) < 0)) mejor = r
    }
    if (mejor) return mejor
    // Prioridad de pecho con cuerpo completo: FA con pecho (FAP) en lugar de FA.
    if (zonas.includes('pecho')) {
      for (const f of faltantesPosibles.values()) {
        if (!f.includes('FA')) continue
        const r = intentar(fechasPlan, f.map(k => (k === 'FA' ? 'FAP' : k)))
        if (r && (!mejor || comparar(r.score, mejor.score) < 0)) mejor = r
      }
      if (mejor) return mejor
    }
    // Con 1 día: si el cuerpo completo de esta semana no entra, el otro (FA ↔ FB) antes que reemplazar.
    if (totalAca === 1 && fechasPlan.length === 1) {
      const otro = intentar(fechasPlan, [lista[0] === 'FA' ? 'FB' : 'FA'])
      if (otro) return otro
    }
    // Sin asignación válida: cambiar uno o más focos por D o S1.
    const faltantes = [...faltantesPosibles.values()][0] ?? []
    for (let k = 1; k <= faltantes.length; k++) {
      let mejorK = null
      const vistos = new Set()
      for (const pos of combinaciones(faltantes.map((_, i) => i), k)) {
        for (let m = 0; m < 2 ** k; m++) {
          const f = [...faltantes]
          pos.forEach((p, j) => { f[p] = REEMPLAZOS[(m >> j) & 1] })
          const key = [...f].sort().join(',')
          if (vistos.has(key)) continue
          vistos.add(key)
          const r = intentar(fechasPlan, f.sort((a, b) => ordenDe(a) - ordenDe(b)))
          if (r && (!mejorK || comparar(r.score, mejorK.score) < 0)) mejorK = r
        }
      }
      if (mejorK) return { ...mejorK, reemplazo: true }
    }
    return null
  }

  let res = resolver(pendientes)
  let descansos = []
  if (res?.reemplazo) avisos.push('Cambiamos algún foco por uno más liviano para respetar el descanso entre días.')
  if (!res) {
    // Último recurso: descanso sugerido en uno o más días.
    for (let k = 1; k <= pendientes.length && !res; k++) {
      let mejorK = null
      for (const quitar of combinaciones(pendientes, k)) {
        const r = resolver(pendientes.filter(f => !quitar.includes(f)))
        if (r && (!mejorK || comparar(r.score, mejorK.score) < 0)) { mejorK = r; descansos = quitar }
      }
      res = mejorK
    }
    if (!res) { res = { asignacion: [], score: [] }; descansos = pendientes }
    for (const f of descansos) avisos.push(`El ${f} conviene descansar: no hay una sesión que respete el descanso de los días de al lado.`)
  }

  // Principal 'A' / 'B': en orden de fecha (también lo hecho), la primera vez de cada patrón pesado es 'A' y la
  // segunda 'B'.
  const vecesPatron = {}
  const porFecha = new Map(res.asignacion.map(a => [a.fecha, a]))
  const fechasOrden = [...new Set([...res.asignacion.map(a => a.fecha), ...diasHechos.map(d => d.fecha)])].sort()
  const principal = {}
  for (const fecha of fechasOrden) {
    const a = porFecha.get(fecha)
    const patrones = a ? [FOCOS[a.foco].patron].filter(Boolean) : diasHechos.find(d => d.fecha === fecha).resumen.piernasPesado
    for (const p of patrones) {
      vecesPatron[p] = (vecesPatron[p] ?? 0) + 1
      if (a) principal[fecha] = vecesPatron[p] === 1 ? 'A' : 'B'
    }
  }

  const asignacion = [
    ...res.asignacion.map(a => ({
      fecha: a.fecha, foco: a.foco, nombre: nombreFoco(a.foco, a.variante), extras: a.extras, principal: principal[a.fecha] ?? null,
      soloArriba: FOCOS[a.foco].soloArriba, variante: a.variante, extrasIds: a.extrasIds,
    })),
    ...descansos.map(fecha => ({ fecha, foco: null, nombre: null, extras: [], principal: null, soloArriba: false, descansoSugerido: true, extrasIds: [] })),
  ].sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
  return { asignacion, avisos }
}

// Búsqueda: todas las formas de poner los focos de `lista` en `fechasPlan` (en orden de fecha, podando los choques
// entre días seguidos), con extras para las prioridades y el auditor completo en cada hoja. Devuelve la mejor
// { asignacion, score } con 0 duras nuevas, o null. score: [H6 sin compensar, blandas, gravedad, preferencia del
// largo, focos sin espalda, extras, orden de focos].
function buscar({ semana, hechos, hechosPorFecha, fechasPlan, lista, zonas, limitadas = [], diaAnterior, diaSiguiente, baseKeys }) {
  const fechas = [...fechasPlan].sort()
  const k = fechas.length
  if (lista.length < k) return null
  const largos = semana.filter(d => d.tipo === 'running_largo').map(d => d.fecha)
  const pegadoAlLargo = (f) => largos.some(l => addDays(l, -1) === f || addDays(l, 1) === f)
  const dAnt = diaAnterior ? conResumen(diaAnterior) : null
  const dSig = diaSiguiente ? conResumen(diaSiguiente) : null

  // Resumen fijo de los días que no se planifican (lo hecho) y de los vecinos.
  const fijo = new Map()
  for (const d of semana) if (!fechas.includes(d.fecha)) fijo.set(d.fecha, { fecha: d.fecha, resumen: resumirSesion(hechosPorFecha.get(d.fecha) ?? []) })
  for (const [f, s] of hechosPorFecha) if (!fijo.has(f) && !fechas.includes(f)) fijo.set(f, { fecha: f, resumen: resumirSesion(s) })
  if (dAnt) fijo.set(dAnt.fecha, dAnt)
  if (dSig) fijo.set(dSig.fecha, dSig)

  const cacheRes = new Map()
  const resumenPlan = (fecha, foco, variante, extrasIds = []) => {
    const key = `${fecha}|${foco}|${variante}|${extrasIds.join(',')}`
    if (!cacheRes.has(key)) {
      cacheRes.set(key, { fecha, resumen: resumirSesion([...(hechosPorFecha.get(fecha) ?? []), { planificada: true, ejercicios: [...composicionFoco(foco, variante), ...extrasIds] }]) })
    }
    return cacheRes.get(key)
  }
  // Los resúmenes salen de cacheRes o de fijo: cada par se compara una sola vez.
  const cacheChoca = new Map()
  const choca = (a, b) => {
    if (!a || !b || !a.resumen.fuerza || !b.resumen.fuerza) return false
    if (!cacheChoca.has(a)) cacheChoca.set(a, new Map())
    const de = cacheChoca.get(a)
    if (!de.has(b)) de.set(b, conflictosPar(a, b).some(x => !baseKeys.has(clave(x))))
    return de.get(b)
  }
  const cacheDias = new Map()
  const masDias = (fecha, n) => {
    const key = fecha + n
    if (!cacheDias.has(key)) cacheDias.set(key, addDays(fecha, n))
    return cacheDias.get(key)
  }

  let mejor = null
  const elegido = []
  const usados = Array(lista.length).fill(false)

  // Resumen del día de la fecha: el ya elegido, el que no se planifica o null.
  const resumenDe = (fecha) => {
    const i = fechas.indexOf(fecha)
    if (i < 0) return fijo.get(fecha)?.resumen ?? null
    return i < elegido.length ? resumenPlan(fecha, elegido[i], elegido.slice(0, i).filter(x => x === elegido[i]).length).resumen : null
  }
  // Descartes rápidos, para no auditar semanas que ya se sabe que no sirven. La racha de espalda de H2…
  const rachaLarga = (fecha, resumen) => {
    if (!resumen.musculos.Espalda) return false
    let n = 1
    for (let f = masDias(fecha, -1); resumenDe(f)?.musculos.Espalda; f = masDias(f, -1)) n++
    for (let f = masDias(fecha, 1); resumenDe(f)?.musculos.Espalda; f = masDias(f, 1)) n++
    return n > ESPALDA_MAX_SEGUIDOS
  }
  // …y H6: ningún extra suma tracción, así que menos tracción que empuje no se puede arreglar.
  const fechasSemana = [...new Set([...semana.map(d => d.fecha), ...hechosPorFecha.keys()])]
  const balance = (r) => (r ? r.traccion - r.empuje : 0)
  const balanceHecho = [...hechosPorFecha.values()].reduce((acc, s) => acc + balance(resumirSesion(s)), 0)
  const faltaTraccion = () => {
    const total = fechasSemana.reduce((acc, f) => acc + balance(resumenDe(f)), 0)
    return total < 0 && total - balanceHecho < 0 // el empuje de más que ya se entrenó no cuenta contra el plan
  }

  const evaluar = () => {
    if (faltaTraccion()) return
    const variantes = {}
    const asig = elegido.map((foco, i) => {
      const variante = variantes[foco] ?? 0
      variantes[foco] = variante + 1
      return { fecha: fechas[i], foco, variante, extras: [], extrasIds: [] }
    })
    const auditar = (a) => auditarSemana({ dias: semanaParaAuditar({ dias: semana, hechos, asignacion: a }), prioridades: zonas, limitadas, diaAnterior, diaSiguiente })
    const nuevasDuras = (r) => r.duras.filter(x => !baseKeys.has(clave(x)))
    // Extras para las prioridades: cada zona en 2 días no seguidos (si la semana tiene 2+ días de gimnasio no seguidos).
    // Un extra solo suma ejercicios: puede completar H3, H4 y H5, no arreglar las otras. Sin eso, no probar extras.
    const inicial = auditar(asig)
    if (nuevasDuras(inicial).some(x => !['H3', 'H4', 'H5'].includes(x.codigo))) return
    // Tampoco quita estas blandas: si ya son más que las de la mejor semana, no la supera.
    const fijas = inicial.blandas.filter(x => ['H6', 'S1', 'S5', 'S6'].includes(x.codigo))
    if (mejor && comparar([Number(fijas.some(x => x.codigo === 'H6')), fijas.length], mejor.score.slice(0, 2)) > 0) return
    const faltaZona = (r, z) => r.duras.some(x => x.codigo === 'H5' && x.detalle.startsWith(zonaLabel(z)))
    for (const z of zonas) {
      if (!faltaZona(asig.some(a => a.extras.length) ? auditar(asig) : inicial, z)) continue
      const sinZona = asig.filter(a => !zonaEn(z, resumenPlan(a.fecha, a.foco, a.variante, a.extrasIds).resumen))
      // Ejercicios de la zona que todavía no están en la semana (H8), en el orden de EXTRAS_ZONA.
      const enSemana = new Set(asig.flatMap(a => [...composicionFoco(a.foco, a.variante), ...a.extrasIds]))
      const pool = (EXTRAS_ZONA[z] ?? []).filter(id => !enSemana.has(id))
      const opciones = [
        ...sinZona.flatMap(a => pool.map(id => [[a, id]])),
        ...combinaciones(sinZona, 2).flatMap(([a, b]) => pool.flatMap(x => pool.filter(y => y !== x).map(y => [[a, x], [b, y]]))),
      ]
      // Primero las que no dejan una sesión con más empuje que tracción.
      const desbalance = (grupo) => grupo.filter(([a, id]) => {
        const r = resumenPlan(a.fecha, a.foco, a.variante, [...a.extrasIds, id]).resumen
        return r.empuje > r.traccion
      }).length
      opciones.sort((x, y) => desbalance(x) - desbalance(y))
      let ok = false
      for (const grupo of opciones) {
        const prueba = asig.map(a => {
          const g = grupo.find(([d]) => d === a)
          return g ? { ...a, extras: [...a.extras, z], extrasIds: [...a.extrasIds, g[1]] } : a
        })
        const r = auditar(prueba)
        if (!faltaZona(r, z) && !nuevasDuras(r).some(x => x.codigo !== 'H5')) {
          asig.splice(0, asig.length, ...prueba)
          ok = true
          break
        }
      }
      if (!ok) return
    }
    // Una prioridad limitada (no puede ir en 2 días): al menos una vez, si hay lugar.
    for (const z of zonas.filter(x => limitadas.includes(x))) {
      if (asig.some(a => zonaEn(z, resumenPlan(a.fecha, a.foco, a.variante, a.extrasIds).resumen)) || [...fijo.values()].some(d => zonaEn(z, d.resumen))) continue
      for (const [i, id] of asig.flatMap((_, j) => (EXTRAS_ZONA[z] ?? []).map(x => [j, x]))) {
        const prueba = asig.map((a, j) => (j === i ? { ...a, extras: [...a.extras, z], extrasIds: [...a.extrasIds, id] } : a))
        if (!nuevasDuras(auditar(prueba)).length) { asig.splice(0, asig.length, ...prueba); break }
      }
    }
    const r = asig.some(a => a.extras.length) ? auditar(asig) : inicial
    if (nuevasDuras(r).length) return
    const pref = asig.filter(a => pegadoAlLargo(a.fecha) && !FOCOS_LIVIANOS.includes(a.foco)).length
    const extras = asig.reduce((acc, a) => acc + a.extras.length, 0)
    const gravedad = r.blandas.reduce((acc, x) => acc + (GRAVEDAD_BLANDA[x.codigo] ?? 1), 0)
    const sinCompensar = Number(r.blandas.some(x => x.codigo === 'H6')) // primero, las que compensan el empuje ya entrenado
    const score = [sinCompensar, r.blandas.length, gravedad, pref, asig.filter(a => esSinEspalda(a.foco)).length, extras, ...asig.map(a => ordenDe(a.foco))]
    if (!mejor || comparar(score, mejor.score) < 0) mejor = { asignacion: asig, score }
  }

  const paso = (i) => {
    if (i === k) { evaluar(); return }
    const fecha = fechas[i]
    const probados = new Set()
    for (let j = 0; j < lista.length; j++) {
      if (usados[j] || probados.has(lista[j])) continue
      probados.add(lista[j])
      for (const foco of [lista[j], ...(SIN_ESPALDA[lista[j]] ?? []).filter(f => zonas.includes('pecho') || !SOLO_CON_PECHO.includes(f))]) {
        const variante = elegido.filter(x => x === foco).length
        const yo = resumenPlan(fecha, foco, variante)
        const antes = masDias(fecha, -1)
        const despues = masDias(fecha, 1)
        const prev = i > 0 && fechas[i - 1] === antes
          ? resumenPlan(antes, elegido[i - 1], elegido.slice(0, i - 1).filter(x => x === elegido[i - 1]).length)
          : fijo.get(antes)
        if (choca(prev, yo) || rachaLarga(fecha, yo.resumen)) continue
        if (!fechas.includes(despues) && choca(yo, fijo.get(despues))) continue
        usados[j] = true
        elegido.push(foco)
        paso(i + 1)
        elegido.pop()
        usados[j] = false
      }
    }
  }
  paso(0)
  return mejor
}
