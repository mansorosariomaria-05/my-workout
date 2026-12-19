// Semanas del plan guardadas en users/{uid}/data/plan (semanas y bloque): armado automático, rehacer desde hoy al
// editar el cuestionario, ediciones de un día, días hechos, versión corta y el interruptor "Con máquinas".
// Funciones PURAS (la escritura está en services/planSync.js). Ver LOGICA_TECNICA.md, sección "Mi semana".
import { validarVariantes } from './validarVariantes.js'
import { exercises as CATALOG } from '../../data/exercises.js'
import { normalizeRespuestas } from '../planAnswers.js'
import { armarSemana } from './semana.js'
import { asignarFocos, FOCOS } from './focos.js'
import { elegirEjerciciosSemana, semanaDelPlan, parPlanOk, semanaParaAuditarReal } from './ejerciciosFoco.js'
import { weekNumber } from '../weekRotation.js'
import { conResumen } from './auditor.js'
import { ZONAS, MAYORES, tipoArriba, zonaEn } from './musculos.js'
import { DIAS_SEMANA } from './propuesta.js'
import { addDays, mondayOf } from '../weeks.js'
import { dateToLocal } from '../dates.js'
import { REAL_WORKOUT_TYPES } from '../streak.js'

export const SEMANAS_GUARDADAS = 8
export const ORIGEN_NUEVA = 'nueva'
export const ORIGEN_EDITADA = 'editada'
// Versión de las reglas de armado (2: sin repetir ejercicios; 3: días anteriores al inicio del plan fuera del plan;
// 4: focos de la semana y ejercicios por bloque, sin plantillas fijas). Una semana guardada con reglas viejas se rearma
// desde hoy al abrir la app (actualizarReglas), sin tocar los días entrenados.
export const REGLAS_SEMANA = 4

export const TIPOS_DIA = [
  { key: 'gimnasio', label: 'Gimnasio' },
  { key: 'running', label: 'Running' },
  { key: 'running_largo', label: 'Running largo' },
  { key: 'clase', label: 'Clase' },
  { key: 'extra', label: 'Extra' },
  { key: 'descanso', label: 'Descanso' },
]
export const tipoLabel = (key) => TIPOS_DIA.find(t => t.key === key)?.label ?? key
const esRunning = (t) => t === 'running' || t === 'running_largo'

// Semanas válidas del documento: un mapa por lunes con `dias` en lista. Lo que no tiene esa forma (por ejemplo, el
// campo `semanas` del plan de carrera eliminado, que era otra cosa) se ignora.
export function semanasValidas(plan) {
  const s = plan?.semanas
  if (!s || typeof s !== 'object' || Array.isArray(s)) return {}
  return Object.fromEntries(Object.entries(s).filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v?.dias)))
}

export const semanaGuardada = (plan, lunes) => semanasValidas(plan)[lunes] ?? null

// ─── Inicio del plan ─────────────────────────────────────────────────────────────────────────────────────────────
// Fecha local 'YYYY-MM-DD' de un valor guardado: Timestamp de Firestore (toDate), { seconds } (caché), Date o texto.
export function fechaGuardada(v) {
  if (!v) return null
  if (typeof v === 'string') return /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null
  const d = typeof v.toDate === 'function' ? v.toDate() : v instanceof Date ? v : Number.isFinite(v.seconds) ? new Date(v.seconds * 1000) : null
  return d && !Number.isNaN(d.getTime()) ? dateToLocal(d) : null
}

// Inicio del plan (data/plan.inicio). Planes viejos sin inicio: la fecha guardada más vieja del documento (creadoEl,
// actualizadoEl); si no hay, el lunes de la primera semana guardada. Nunca después del domingo de la primera semana
// guardada (si el plan ya tenía esa semana, empezó antes). null sin fechas.
export function inicioDelPlan(plan) {
  if (!plan) return null
  if (typeof plan.inicio === 'string' && plan.inicio) return plan.inicio
  const fechas = [plan.creadoEl, plan.actualizadoEl].map(fechaGuardada).filter(Boolean).sort()
  const primera = Object.keys(semanasValidas(plan)).sort()[0] ?? null
  if (!fechas.length) return primera
  return primera && fechas[0] > addDays(primera, 6) ? primera : fechas[0]
}

// ¿La fecha es anterior al inicio del plan?
export const antesDelInicio = (fecha, inicio) => !!inicio && fecha < inicio

// Las `max` semanas más recientes (por lunes).
export function podarSemanas(semanas, max = SEMANAS_GUARDADAS) {
  const claves = Object.keys(semanas ?? {}).sort().slice(-max)
  return Object.fromEntries(claves.map(k => [k, semanas[k]]))
}

// Tipo efectivo de un día: la edición de esta semana o el del plan.
export const tipoDelDia = (semana, dia) => semana?.ediciones?.[dia] ?? semana?.dias?.find(d => d.dia === dia)?.tipo ?? 'descanso'

// Versión corta de una rutina nueva: los dos primeros pares (y los saltos si van primero), pero sin perder las zonas
// prioritarias que la rutina tiene: si una no quedó, un accesorio del segundo par se cambia por el ejercicio de esa zona
// (misma región, sin sacar tracción, otra prioridad ni el único ejercicio de un músculo mayor, y con un par que sigue
// siendo compatible). Si no se puede cambiar ninguno, el ejercicio de la zona se suma al final, suelto.
// → { corta: ids, paresCorta: [[id, id]] }.
export function armarCorta(rutina, prioridades = []) {
  const ids = rutina?.ids ?? []
  const corta = idsCortos(ids)
  const pares = (rutina?.pares ?? []).map(p => [...p])
  const musc = (id) => CATALOG.find(e => e.id === id)?.muscle
  const region = (id) => (tipoArriba(CATALOG.find(e => e.id === id)) ? 'arriba' : 'abajo')
  const traccion = (id) => !!tipoArriba(CATALOG.find(e => e.id === id))?.startsWith('traccion')
  const grupos = (prioridades ?? []).filter(z => ZONAS[z]).map(z => ZONAS[z].grupos)
  const tiene = (lista, g) => lista.some(id => g.includes(musc(id)))
  const principales = new Set(rutina?.principales ?? [])
  for (const g of grupos) {
    if (tiene(corta, g) || !tiene(ids, g)) continue
    const candidatos = ids.filter(id => !corta.includes(id) && g.includes(musc(id)))
    let hecho = false
    for (const c of candidatos) {
      for (const sale of [...corta].reverse()) {
        if (principales.has(sale) || esSalto(sale) || region(sale) !== region(c)) continue
        if (traccion(sale) && !traccion(c)) continue
        const sin = corta.filter(x => x !== sale)
        if (grupos.some(o => o !== g && tiene(corta, o) && !tiene([...sin, c], o))) continue
        if (MAYORES.includes(musc(sale)) && musc(c) !== musc(sale) && !sin.some(x => musc(x) === musc(sale))) continue
        const par = pares.find(p => p.includes(sale))
        const compa = par?.find(x => x !== sale)
        if (compa && !parPlanOk(CATALOG.find(e => e.id === c), CATALOG.find(e => e.id === compa))) continue
        corta[corta.indexOf(sale)] = c
        if (par) par[par.indexOf(sale)] = c
        hecho = true
        break
      }
      if (hecho) break
    }
    // Sin cambio posible: el de la zona va al final, suelto.
    if (!hecho && candidatos.length) corta.push(candidatos[0])
  }
  const enCorta = new Set(corta)
  return { corta, paresCorta: pares.filter(p => p.every(x => enCorta.has(x))) }
}

// Rutina guardada de un día de gimnasio: { foco, principal, nombre, ids, series, huecos, principales, pares, corta,
// paresCorta, maquinas: { ids, series, huecos, pares } }. Las viejas (plantilla, sin series ni pares) se siguen leyendo.
export const MENSAJE_NO_DISPONIBLE = 'Planificación no disponible. Tus restricciones o los días disponibles impiden armar una sesión compatible. Revisá tu plan.'

// Recorrer ambos interruptores hasta que no aparezcan estados nuevos.
// Acortar y volver a ampliar puede conservar sustituciones de una activación previa.
export function variantesRegistro({ fecha, rutina }) {
  const crear = exerciseId => ({ exerciseId })
  const cola = [
    { lista: rutina.ids.map(crear), corta: false, conMaquinas: false },
    { lista: rutina.corta.map(crear), corta: true, conMaquinas: false },
  ]
  const vistas = new Set()
  const unicas = new Map()
  const agregar = ids => {
    const series = Object.fromEntries(ids.map(id => [id, seriesDeRutina(rutina, id)]))
    unicas.set(ids.join(','), { fecha, foco: rutina.foco, ids, series })
  }
  agregar(rutina.maquinas.ids)
  for (const { lista, corta, conMaquinas } of cola) {
    const ids = lista.map(e => e.exerciseId)
    const clave = JSON.stringify([ids, corta, conMaquinas])
    if (vistas.has(clave)) continue
    // Si la exploración excede el límite, rechazar la propuesta completa.
    if (vistas.size >= 32) return []
    vistas.add(clave)
    agregar(ids)
    cola.push(
      { lista: aplicarMaquinas(lista, rutina, !conMaquinas, crear), corta, conMaquinas: !conMaquinas },
      { lista: aplicarCorta(lista, rutina, { corta: !corta, conMaquinas }, crear), corta: !corta, conMaquinas },
    )
  }
  return [...unicas.values()]
}

const rutinaGuardable = (s, maq, prioridades, minutosSolicitados, minutosGenerados) => ({
  ...(minutosGenerados < minutosSolicitados ? { minutosSolicitados, minutosGenerados } : {}),
  foco: s.foco, principal: s.principal ?? null, nombre: s.nombre, ids: s.ids, series: s.series, huecos: s.huecos,
  principales: s.principales, pares: s.pares, ...armarCorta(s, prioridades),
  maquinas: maq ? { ids: maq.ids, series: maq.series, huecos: maq.huecos, pares: maq.pares } : null,
})

// ¿Hay algún entrenamiento registrado esa fecha?
const hayEntrenamiento = (workouts, fecha) => (workouts ?? []).some(w => w.date === fecha)

// El domingo anterior para las reglas de días seguidos, con el sábado (anterior) para la racha de espalda. null si no se
// entrenó fuerza o fue antes del plan.
function diaPrevio(domingo, workouts, inicio) {
  const dia = (fecha) => {
    const sesiones = antesDelInicio(fecha, inicio) ? [] : (workouts ?? []).filter(w => w.type === 'fuerza' && w.date === fecha)
    return sesiones.length ? { fecha, sesiones } : null
  }
  const dom = dia(domingo)
  return dom && { ...dom, anterior: dia(addDays(domingo, -1)) }
}

const hayFuerza = (workouts, fecha) => (workouts ?? []).some(w => w.type === 'fuerza' && w.date === fecha)

// ¿Se puede usar "Actualizar rutinas pendientes"? Si queda algún día de gimnasio sin entrenar, desde hoy inclusive
// mientras hoy no haya fuerza registrada. dias: los de diasDeLaSemana.
export const hayPendientes = (dias, hoy, workouts = []) => dias.some(d => !d.antesDelPlan && !d.hecho && d.fecha >= hoy &&
  (d.tipo === 'gimnasio' || d.descansoSugerido) && !(d.fecha === hoy && hayFuerza(workouts, hoy)))

// Línea simple de Mi semana cuando asignarFocos sugirió descanso o cambió un foco por uno más liviano.
export function avisoSemana({ descansos = 0, reemplazo = false, sesiones = 0 }) {
  if (descansos > 0) return `Esta semana: ${sesiones} ${sesiones === 1 ? 'sesión' : 'sesiones'} para que tus piernas descansen`
  if (reemplazo) return 'Esta semana: una sesión más liviana para que tus piernas descansen'
  return null
}

// Prioridades que no quedaron en 2 días no seguidos (días de gimnasio pegados, lo ya entrenado o la recuperación no lo
// permiten). Con un solo día de gimnasio no se informa: es obvio.
function prioridadesSinDosDias({ dias, hechos, nuevas, prioridades }) {
  const sesiones = new Map(nuevas.map(n => [n.fecha, n.rutina]))
  const fuerza = semanaParaAuditarReal({ dias, hechos, sesiones }).map(d => conResumen(d)).filter(d => d.resumen.fuerza)
  if (fuerza.length < 2) return []
  return prioridades.filter(z => {
    const con = fuerza.filter(d => zonaEn(z, d.resumen))
    return ZONAS[z] && !con.some((a, i) => con.slice(i + 1).some(b => addDays(a.fecha, 1) !== b.fecha))
  })
}
export function avisoPrioridades(zonas) {
  if (!zonas.length) return null
  return `Esta semana: ${zonas.map(z => ZONAS[z].label).join(' y ')}, una sola vez o en días pegados para respetar la recuperación`
}

// Arma (o rearma) la semana. Sin `guardada`, entera. Con `guardada`, los días que quedan como estaban (tipo, rutina y
// edición) son los anteriores a `hoy` y los que tienen entrenamientos registrados (o un gimnasio hecho con planDia);
// el resto se rehace con las respuestas y `ediciones` (tipos de "solo esta semana" que siguen).
//   1. Focos (asignarFocos): los días de gimnasio que faltan (desde hoy y desde el inicio del plan), con las sesiones
//      de fuerza ya hechas esta semana y el domingo anterior; FA/FB alternan por la semana del plan.
//   2. Ejercicios (elegirEjerciciosSemana): la versión básica y la de máquinas (con los mismos principales), auditadas,
//      con el bloque de 6 semanas contado desde el inicio del plan.
// Devuelve { semana: { dias, rutinas, ediciones, origen, reglas, aviso }, bloque } o null sin respuestas.
export function construirSemana({
  respuestas, lunes, hoy = null, inicio = null, guardada = null, ediciones = {}, neverIds = [], workouts = [],
  bloque = null, origen = ORIGEN_NUEVA,
}) {
  const s = armarSemana(respuestas, lunes, { inicio })
  if (!s) return null
  const r = normalizeRespuestas(respuestas)
  const fechas = DIAS_SEMANA.map((_, i) => addDays(lunes, i))
  const hechoGym = (i) => diaHecho('gimnasio', fechas[i], workouts, { lunes, dia: DIAS_SEMANA[i] })
  // Hoy, un día de gimnasio con otra cosa registrada (una caminata, una clase) todavía se puede rehacer: falta la fuerza.
  const gimnasioDeHoy = (dia, i) => fechas[i] === hoy && tipoDelDia(guardada, dia) === 'gimnasio' && !hayFuerza(workouts, fechas[i])
  const queda = DIAS_SEMANA.map((dia, i) => !!guardada && (
    (hoy && fechas[i] < hoy) || (hayEntrenamiento(workouts, fechas[i]) && !gimnasioDeHoy(dia, i)) || (tipoDelDia(guardada, dia) === 'gimnasio' && hechoGym(i))
  ))
  const edic = Object.fromEntries(Object.entries(ediciones ?? {}).filter(([dia]) => !queda[DIAS_SEMANA.indexOf(dia)]))
  const tipoEf = DIAS_SEMANA.map((dia, i) => (s.dias[i].antesDelPlan ? null : queda[i] ? tipoDelDia(guardada, dia) : (edic[dia] ?? s.dias[i].tipo)))
  const desde = [hoy, inicio].filter(Boolean).sort().pop() ?? null

  // 1. Focos.
  const fuerzaEn = (fecha) => (workouts ?? []).filter(w => w.type === 'fuerza' && w.date === fecha)
  const hechos = fechas.filter(f => !antesDelInicio(f, inicio)).flatMap(f => (fuerzaEn(f).length ? [{ fecha: f, sesiones: fuerzaEn(f) }] : []))
  const domingo = addDays(lunes, -1)
  const diaAnterior = diaPrevio(domingo, workouts, inicio)
  const diasFocos = fechas.map((fecha, i) => ({
    fecha, tipo: tipoEf[i] ?? 'descanso',
    pendiente: !queda[i] && (!desde || fecha >= desde) && !(tipoEf[i] === 'gimnasio' && hechoGym(i)),
  }))
  const semanaNumero = semanaDelPlan(lunes, inicio) ?? weekNumber(lunes)
  const prioridades = r.prioridades ?? []

  // 2. Ejercicios: básica y con máquinas (mismos principales).
  const preparar = (limitadas) => {
    const focos = asignarFocos({ dias: diasFocos, hechos, diaAnterior, prioridades, limitadas, semanaNumero })
    return { ...focos, limitadas, descansos: focos.asignacion.filter(a => a.descansoSugerido).length }
  }
  const comunDe = ({ asignacion, limitadas }) => ({
    asignacion, dias: diasFocos, hechos, diaAnterior, prioridades, limitadas, minutos: r.minutos ?? 60,
    evitarEspalda: !!r.evitar?.espalda, neverIds, workouts, lunes, inicio,
  })
  const generar = (plan, minutos, simple) => {
    const comun = comunDe(plan)
    const pendientes = plan.asignacion.filter(a => a.foco)
    const basica = elegirEjerciciosSemana({ ...comun, minutos, bloque })
    const principalesPorFecha = Object.fromEntries(basica.sesiones.map(x => [x.fecha,
      Object.fromEntries(Object.entries(x.huecos).filter(([, id]) => x.principales.includes(id)))]))
    const maq = simple ? basica : elegirEjerciciosSemana({ ...comun, minutos, conMaquinas: true, basicas: basica.sesiones, bloque: basica.bloque, principalesPorFecha })
    const nuevas = basica.sesiones.map((x, i) => ({ fecha: x.fecha, rutina: rutinaGuardable(x, maq.sesiones[i], comun.prioridades, comun.minutos, minutos) }))
    return nuevas.length === pendientes.length && validarVariantes(comun, nuevas.map(variantesRegistro))
      ? { nuevas, bloque: maq.bloque } : null
  }
  // Cada selección tiene hasta seis intentos. Simplificar equipo; si no alcanza (o se pierden días) y hay prioridades,
  // probar sin exigirles 2 días: una prioridad que no puede ir dos veces no deja a nadie sin sesiones. Por último, acortar.
  const minutos = r.minutos ?? 60
  const completa = (plan) => generar(plan, minutos, false) ?? generar(plan, minutos, true)
  let plan = preparar([])
  let resultado = completa(plan)
  if (prioridades.length && (!resultado || plan.descansos)) {
    for (const limitadas of [...prioridades.map(z => [z]), ...(prioridades.length > 1 ? [prioridades] : [])]) {
      const otro = preparar(limitadas)
      if (resultado && otro.descansos >= plan.descansos) continue
      const res = completa(otro)
      if (res) { plan = otro; resultado = res }
      if (resultado && !plan.descansos) break
    }
  }
  if (!resultado && minutos > 30) resultado = generar(plan, 30, true)
  const { asignacion, avisos } = plan
  const nuevas = resultado?.nuevas ?? []
  const fallidas = new Set(resultado ? [] : asignacion.filter(a => a.foco).map(a => a.fecha))

  const rutinas = {}
  DIAS_SEMANA.forEach((dia, i) => { if (queda[i] && guardada.rutinas?.[dia]) rutinas[dia] = guardada.rutinas[dia] })
  const sugeridos = new Set(asignacion.filter(a => a.descansoSugerido).map(a => a.fecha))
  for (const x of nuevas) rutinas[DIAS_SEMANA[fechas.indexOf(x.fecha)]] = x.rutina

  const dias = s.dias.map((d, i) => {
    if (queda[i]) return guardada.dias.find(x => x.dia === d.dia) ?? d
    const { sesion, ...resto } = d // eslint-disable-line no-unused-vars
    if (fallidas.has(d.fecha)) return { ...resto, noDisponible: true }
    return sugeridos.has(d.fecha) ? { ...resto, descansoSugerido: true, descansoAplicado: true } : resto
  })
  const edicionesFinales = {}
  DIAS_SEMANA.forEach((dia, i) => {
    const e = queda[i] ? guardada.ediciones?.[dia] : edic[dia]
    if (e && e !== dias[i].tipo) edicionesFinales[dia] = e
  })
  // Días anteriores al inicio del plan: fuera del plan, sin rutina ni edición.
  dias.forEach((d, i) => {
    if (!antesDelInicio(d.fecha, inicio)) return
    const { sesion, caminata, claseTipo, descansoSugerido, ...resto } = d // eslint-disable-line no-unused-vars
    dias[i] = { ...resto, antesDelPlan: true }
    delete rutinas[d.dia]
    delete edicionesFinales[d.dia]
  })
  const sesionesSemana = hechos.length + nuevas.length
  const avisoBase = fallidas.size ? MENSAJE_NO_DISPONIBLE : avisoSemana({ descansos: sugeridos.size, reemplazo: avisos.length > 0 && !sugeridos.size, sesiones: sesionesSemana })
  const unaVez = fallidas.size ? [] : prioridadesSinDosDias({ dias: diasFocos, hechos, nuevas, prioridades })
  const avisoZonas = avisoPrioridades(unaVez)
  const aviso = avisoBase && avisoZonas ? `${avisoBase}. ${avisoZonas.replace('Esta semana: ', '')}` : avisoBase ?? avisoZonas
  const ordenadas = Object.fromEntries(DIAS_SEMANA.filter(d => rutinas[d]).map(d => [d, rutinas[d]]))
  return {
    semana: {
      dias, rutinas: ordenadas, ediciones: edicionesFinales, origen, reglas: REGLAS_SEMANA, aviso,
      ...(resultado && plan.limitadas.length ? { prioridadesLimitadas: plan.limitadas } : {}),
    },
    bloque: resultado ? resultado.bloque : bloque,
  }
}

// Semana nueva desde las respuestas (armado automático). hoy: los días anteriores sin entrenar no se toman en cuenta
// para los focos.
export function armarSemanaPlan({ respuestas, lunes, hoy = null, inicio = null, neverIds = [], workouts = [], bloque = null, origen = ORIGEN_NUEVA }) {
  return construirSemana({ respuestas, lunes, hoy, inicio, neverIds, workouts, bloque, origen })
}

// Al guardar el cuestionario ("Editar mi plan"): la semana se rehace para hoy y los días que faltan, sin las ediciones
// de esos días. Sin semana guardada, entera.
export function rehacerDesdeHoy({ guardada, conservarEdiciones = false, respuestas, lunes, hoy, inicio = null, neverIds = [], workouts = [], bloque = null }) {
  return construirSemana({ respuestas, lunes, hoy, inicio, guardada, ediciones: conservarEdiciones ? guardada?.ediciones ?? {} : {}, neverIds, workouts, bloque, origen: ORIGEN_EDITADA })
}

// "Cambiar este día": otro tipo solo para esta semana (ediciones; volver al tipo del plan la borra). Hoy y los días que
// faltan se rearman con los focos (sin repetir ejercicios); los anteriores y los entrenados no cambian. El plan
// base (respuestas, tipos de `dias`) no cambia. Devuelve { semana, bloque }.
export function editarDia({ semana, dia, tipo, respuestas, lunes, hoy = null, inicio = null, neverIds = [], workouts = [], bloque = null }) {
  // Un día anterior al inicio del plan no se puede cambiar.
  if (antesDelInicio(addDays(lunes, DIAS_SEMANA.indexOf(dia)), inicio)) return { semana, bloque }
  const ediciones = { ...(semana.ediciones ?? {}) }
  ediciones[dia] = tipo
  const res = construirSemana({
    respuestas, lunes, hoy, inicio, guardada: semana, ediciones, neverIds, workouts, bloque, origen: semana.origen ?? ORIGEN_EDITADA,
  })
  return res ?? { semana: { ...semana, ediciones }, bloque }
}

// Semana guardada con reglas viejas (sin `reglas` o menor que REGLAS_SEMANA): se rearma desde hoy con las nuevas,
// conservando las ediciones de "solo esta semana". null si ya está al día.
export function actualizarReglas({ guardada, respuestas, lunes, hoy, inicio = null, neverIds = [], workouts = [], bloque = null }) {
  if (!guardada || (guardada.reglas ?? 1) >= REGLAS_SEMANA) return null
  return construirSemana({
    respuestas, lunes, hoy, inicio, guardada, ediciones: guardada.ediciones ?? {}, neverIds, workouts, bloque,
    origen: guardada.origen ?? ORIGEN_NUEVA,
  })
}
// ─── Hechos ──────────────────────────────────────────────────────────────────────────────────────────────────────
const esRunningWorkout = (w) => w.type === 'cardio' && /^running$/i.test(String(w.activity ?? '').trim())

// ¿Está hecho el día? Gimnasio: fuerza ese día (o una sesión del plan de ese día, planDia). Running / Running largo:
// cardio de running. Clase: clase. Extra: cualquier entrenamiento. Descanso: nunca.
export function diaHecho(tipo, fecha, workouts, { lunes = null, dia = null } = {}) {
  const ese = (workouts ?? []).filter(w => w.date === fecha)
  switch (tipo) {
    case 'gimnasio':
      return ese.some(w => w.type === 'fuerza') ||
        (!!lunes && (workouts ?? []).some(w => w.type === 'fuerza' && w.planDia?.lunes === lunes && w.planDia?.dia === dia))
    case 'running':
    case 'running_largo': return ese.some(esRunningWorkout)
    case 'clase': return ese.some(w => w.type === 'clase')
    case 'extra': return ese.length > 0
    default: return false
  }
}

// Días de la semana con tipo efectivo y si están hechos. Un día anterior al inicio del plan (antesDelPlan en la semana
// guardada, o fecha < inicio) queda fuera del plan: tipo null, sin rutina, y hecho = hubo algún entrenamiento real.
export function diasDeLaSemana(semana, lunes, workouts, { inicio = null } = {}) {
  return DIAS_SEMANA.map((dia, i) => {
    const d = semana?.dias?.find(x => x.dia === dia) ?? { dia, fecha: addDays(lunes, i), tipo: 'descanso' }
    if (d.antesDelPlan || antesDelInicio(d.fecha, inicio)) {
      return {
        dia, fecha: d.fecha, tipo: null, antesDelPlan: true, editado: false, rutina: null,
        hecho: (workouts ?? []).some(w => w.date === d.fecha && REAL_WORKOUT_TYPES.includes(w.type)),
      }
    }
    const tipo = d.descansoSugerido ? 'descanso' : tipoDelDia(semana, dia)
    return {
      ...d, tipo, editado: !!semana?.ediciones?.[dia],
      rutina: tipo === 'gimnasio' ? (semana?.rutinas?.[dia] ?? null) : null,
      hecho: diaHecho(tipo, d.fecha, workouts, { lunes, dia }),
    }
  })
}

// Sesiones planificadas de una lista de días (sin Descanso, Extra ni días antes del inicio del plan).
export const esPlanificado = (d) => !d.noDisponible && !!d.tipo && !d.antesDelPlan && d.tipo !== 'descanso' && d.tipo !== 'extra'

// Lunes de la semana del inicio (para la racha).
export const lunesDelInicio = (inicio) => (inicio ? mondayOf(inicio) : null)
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const diaYMes = (fecha) => { const [, m, d] = fecha.split('-').map(Number); return { d, m: MESES[m - 1] } }

// "lun 15 – dom 21 dic"; si cambia el mes, "lun 29 dic – dom 4 ene".
export function rangoSemana(lunes) {
  const a = diaYMes(lunes)
  const b = diaYMes(addDays(lunes, 6))
  return a.m === b.m ? `lun ${a.d} – dom ${b.d} ${b.m}` : `lun ${a.d} ${a.m} – dom ${b.d} ${b.m}`
}

// Qué trabajan las piernas en la sesión (tarjeta del día): Cadera, Rodilla, Liviano o Solo tren superior. Rutinas
// viejas guardadas (con plantilla): cadera_traccion → Cadera, rodilla_empuje → Rodilla, las suaves → Liviano.
const ETIQUETA_FOCO = { A: 'Cadera', C: 'Cadera', FA: 'Cadera', FAP: 'Cadera', AN: 'Cadera', CN: 'Cadera', B: 'Rodilla', BN: 'Rodilla', BP: 'Rodilla', BL: 'Rodilla', FB: 'Rodilla', D: 'Liviano', S1: 'Solo tren superior', S2: 'Solo tren superior' }
const ETIQUETA_PLANTILLA_VIEJA = { cadera_traccion: 'Cadera', rodilla_empuje: 'Rodilla' }
export function etiquetaFoco(rutina) {
  if (!rutina) return null
  if (rutina.foco) return ETIQUETA_FOCO[rutina.foco] ?? null
  if (rutina.plantilla) return ETIQUETA_PLANTILLA_VIEJA[rutina.plantilla] ?? 'Liviano'
  return null
}
// Proyección de lectura. Nunca se escribe en caché ni se envía a Firestore.
export function revisarSemanaActual({ plan, lunes, hoy, workouts = [], neverIds }) {
  const semana = semanaGuardada(plan, lunes)
  if (semana?.reglas !== 4 || mondayOf(hoy) !== lunes) return plan
  const inicio = inicioDelPlan(plan)
  const dias = diasDeLaSemana(semana, lunes, workouts, { inicio })
  const pendientes = dias.filter(d => d.tipo === 'gimnasio' && !d.hecho && !d.noDisponible)
  if (!pendientes.length) return plan
  const r = normalizeRespuestas(plan.respuestas)
  const fuerza = workouts.filter(w => w.type === 'fuerza' && !antesDelInicio(w.date, inicio))
  const domingo = addDays(lunes, -1)
  const contexto = {
    dias, neverIds, evitarEspalda: !!r.evitar?.espalda, prioridades: r.prioridades ?? [],
    limitadas: semana.prioridadesLimitadas ?? [],
    hechos: fuerza.filter(w => w.date >= lunes && w.date <= addDays(lunes, 6)),
    diaAnterior: diaPrevio(domingo, workouts, inicio),
  }
  const opciones = ({ fecha, rutina }) => {
    if (!rutina || !focoValido(rutina.foco) || !Array.isArray(rutina.ids) ||
        !Array.isArray(rutina.corta) || !Array.isArray(rutina.maquinas?.ids) ||
        !Array.isArray(rutina.principales)) return []
    return variantesRegistro({ fecha, rutina })
  }
  // Una sesión pasada sin realizar no debe completar artificialmente la cobertura futura.
  const futuras = pendientes.filter(d => d.fecha >= hoy)
  const invalidas = new Set()
  if (!validarVariantes(contexto, futuras.map(opciones))) futuras.forEach(d => invalidas.add(d.dia))
  for (const d of pendientes.filter(d => d.fecha < hoy && d.rutina)) {
    const conPendiente = [d, ...futuras].map(opciones)
    if (!validarVariantes(contexto, conPendiente)) invalidas.add(d.dia)
  }
  if (!invalidas.size) return plan
  const rutinas = { ...semana.rutinas }
  invalidas.forEach(dia => delete rutinas[dia])
  const vista = {
    ...semana, rutinas,
    requiereActualizacion: !!neverIds && futuras.some(d => invalidas.has(d.dia)),
    dias: semana.dias.map(d => invalidas.has(d.dia) ? { ...d, revisar: !!neverIds, verificando: !neverIds } : d),
  }
  return { ...plan, semanas: { ...plan.semanas, [lunes]: vista } }
}

export const AVISO_REVISION = 'Esta rutina necesita una revisión. Actualizá las sesiones pendientes desde Mi semana.'
export const textoAdaptacion = r => r?.minutosGenerados < r?.minutosSolicitados
  ? `Sesión adaptada de ${r.minutosSolicitados} a ${r.minutosGenerados} min para respetar tus restricciones y los días disponibles.`
  : null

export const focoValido = (f) => !!FOCOS[f]

// ─── Sesión del plan en el registro ──────────────────────────────────────────────────────────────────────────────
const esSalto = (id) => CATALOG.find(e => e.id === id)?.pattern === 'salto'

// Versión corta: los dos primeros pares (4 ejercicios), más los saltos si van primero.
export function idsCortos(ids) {
  const lista = ids ?? []
  return lista.slice(0, esSalto(lista[0]) ? 5 : 4)
}

// Ids que carga una sesión del plan. Corta: la guardada (rutinas nuevas, armarCorta) o los dos primeros pares.
export const idsDeSesion = (rutina, { corta = false } = {}) => (corta ? [...(rutina?.corta ?? idsCortos(rutina?.ids))] : [...(rutina?.ids ?? [])])

// Series de un ejercicio en la rutina (4 en los principales a 75/90 min); null en rutinas viejas (sin series).
export const seriesDeRutina = (rutina, id) => rutina?.series?.[id] ?? rutina?.maquinas?.series?.[id] ?? null

// Interruptor "Con máquinas": reemplaza cada accesorio de la lista por el del mismo hueco de la otra versión (básica ↔
// con máquinas). No toca principales, saltos, ejercicios que no son de la rutina, ni los que tienen series cargadas en
// esta sesión (entry.tocado). crear(id) arma la entrada nueva (buildEntry, con la precarga de siempre).
export function aplicarMaquinas(entries, rutina, conMaquinas, crear) {
  if (!rutina?.maquinas) return entries
  const desde = conMaquinas ? rutina.huecos : rutina.maquinas.huecos
  const hacia = conMaquinas ? rutina.maquinas.huecos : rutina.huecos
  const fijos = new Set(rutina.principales ?? [])
  const huecoDe = new Map(Object.entries(desde ?? {}).map(([n, id]) => [id, n]))
  const enLista = new Set(entries.map(e => e.exerciseId))
  return entries.map(e => {
    const n = huecoDe.get(e.exerciseId)
    if (n == null || fijos.has(e.exerciseId) || esSalto(e.exerciseId) || e.tocado) return e
    const nuevo = hacia?.[n]
    if (!nuevo || nuevo === e.exerciseId || enLista.has(nuevo)) return e
    const entrada = crear(nuevo)
    if (!entrada) return e
    enLista.delete(e.exerciseId); enLista.add(nuevo)
    return entrada
  })
}

// Interruptor "Versión corta": rearma la lista con la versión corta (idsDeSesion) o la rutina completa, en su orden.
// Cada posición de la rutina usa la entrada que ya está (el ejercicio, su par con máquinas o el que lo reemplazó con
// "Cambiar"); las que faltan se crean (con la versión con máquinas si el interruptor está prendido). Al acortar, las
// posiciones que sobran se quitan salvo que tengan series cargadas en esta sesión (tocado). Los ejercicios agregados
// que no son de la rutina quedan al final.
export function aplicarCorta(entries, rutina, { corta, conMaquinas = false }, crear) {
  const ids = rutina?.ids ?? []
  if (!ids.length) return entries
  const otra = new Map()
  if (rutina.maquinas) {
    Object.entries(rutina.huecos ?? {}).forEach(([n, id]) => {
      const m = rutina.maquinas.huecos?.[n]
      if (m && m !== id) { otra.set(id, m); otra.set(m, id) }
    })
  }
  const fijos = new Set(rutina.principales ?? [])
  const orden = idsDeSesion(rutina, { corta })
  const enOrden = new Set(orden)
  const usadas = new Set()
  const salida = []
  ;[...orden, ...ids.filter(id => !enOrden.has(id))].forEach((id) => {
    const alt = otra.get(id)
    const e = entries.find(x => !usadas.has(x) &&
      [x.exerciseId, x.originalExerciseId].some(v => v && (v === id || v === alt)))
    if (e) usadas.add(e)
    if (enOrden.has(id)) {
      if (e) { salida.push(e); return }
      const usarMaq = conMaquinas && alt && !fijos.has(id) && !esSalto(id)
      const nueva = (usarMaq ? crear(alt) : null) ?? crear(id)
      if (nueva) salida.push(nueva)
    } else if (e?.tocado) {
      salida.push(e)
    }
  })
  entries.forEach(x => { if (!usadas.has(x)) salida.push(x) })
  return salida
}

// Campo planDia del entrenamiento guardado (solo sesiones del plan): { planDia: { lunes, dia, nombre? } } o {}. nombre:
// el de la sesión del plan (focos.js), que es el título del entrenamiento (tituloFuerza). El "Gimnasio corto" de un
// día Extra (planSesion.extra) usa la rutina de otro día pero no lo marca hecho.
export const planDiaDe = (detail) => (detail?.planSesion?.lunes && detail?.planSesion?.dia && !detail.planSesion.extra
  ? { planDia: { lunes: detail.planSesion.lunes, dia: detail.planSesion.dia, ...(detail.planSesion.nombre ? { nombre: detail.planSesion.nombre } : {}) } }
  : {})