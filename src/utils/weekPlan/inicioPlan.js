import { getWeekStartLocal } from '../dates.js'
import { MENSAJE_NO_DISPONIBLE, AVISO_REVISION, textoAdaptacion } from './semanasPlan.js'
// Inicio alrededor del plan: tarjeta "Hoy", tira de la semana y anillo "Esta semana". Funciones PURAS sobre el plan
// guardado (semanas, sección "Mi semana"), los entrenamientos y la fecha. Ver LOGICA_TECNICA.md, sección "Inicio".
import { hasSavedAnswers, diaNombre, CLASES } from '../planAnswers.js'
import { REAL_WORKOUT_TYPES } from '../streak.js'
import { armarSemana } from './semana.js'
import { DIAS_SEMANA } from './propuesta.js'
import { listosParaSubir } from '../listosParaSubir.js'
import { addDays } from '../weeks.js'
import { conflictosPar, ESPALDA_MAX_SEGUIDOS, conResumen } from './auditor.js'
import {
  semanaGuardada, semanasValidas, diasDeLaSemana, tipoLabel, idsDeSesion, seriesDeRutina, inicioDelPlan, esPlanificado, lunesDelInicio,
} from './semanasPlan.js'

const LETRAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const esReal = (w) => REAL_WORKOUT_TYPES.includes(w.type)

// Estado de navegación de cada acción de la tarjeta (lo usa el componente con navigate).
export const accionPlan = (lunes, dia, corta = false, extra = false) =>
  ({ path: '/registro', state: { type: 'fuerza', plan: { lunes, dia, corta, ...(extra ? { extra: true } : {}) } } })
export const accionCardio = (detail) => ({ path: '/registro', state: { type: 'cardio', detail } })
// Clase del plan: precarga la clase si es una de la lista; si no, "Otra" con el texto.
export const accionClase = (claseTipo) => ({
  path: '/registro',
  state: { type: 'clase', ...(claseTipo ? { detail: CLASES.includes(claseTipo) ? { clase: claseTipo } : { clase: 'otra', otra: claseTipo } } : {}) },
})

// Días de la semana guardada (o, si todavía no se armó, los de las respuestas sin rutina). Los anteriores al inicio del
// plan quedan fuera del plan (antesDelPlan, tipo null).
export function diasPlan(plan, lunes, workouts) {
  const inicio = inicioDelPlan(plan)
  const guardada = semanaGuardada(plan, lunes)
  if (guardada) return diasDeLaSemana(guardada, lunes, workouts, { inicio })
  const s = armarSemana(plan?.respuestas, lunes, { inicio })
  return s ? diasDeLaSemana({ dias: s.dias, rutinas: {}, ediciones: {} }, lunes, workouts, { inicio }) : null
}

// Texto corto de un día: la rutina si es de gimnasio y la tiene; si no, el tipo ("Clase · Strong").
export const textoDia = (d) => (d.tipo === 'gimnasio' && d.rutina?.nombre ? d.rutina.nombre
  : d.tipo === 'clase' && d.claseTipo ? `Clase · ${d.claseTipo}` : tipoLabel(d.tipo))

// Próxima sesión planificada sin hacer después de hoy (esta semana; si no queda, la primera de la semana que viene
// según las respuestas). null si no hay.
function proxima(plan, lunes, hoy, dias, workouts) {
  const resto = dias.find(d => d.fecha > hoy && esPlanificado(d) && !d.hecho)
  if (resto) return { dia: resto.dia, diaNombre: diaNombre(resto.dia), texto: textoDia(resto) }
  const sig = diasPlan(plan, addDays(lunes, 7), workouts)
  const d = sig?.find(esPlanificado)
  return d ? { dia: d.dia, diaNombre: diaNombre(d.dia), texto: textoDia(d) } : null
}

// subirPeso: cuántos ejercicios de la rutina tienen '+ peso' disponible hoy (listosParaSubir).
const gimnasioDe = (lunes, d, ctx = null) => ({
  ...(textoAdaptacion(d.rutina) ? { adaptacion: textoAdaptacion(d.rutina) } : {}),
  dia: d.dia, nombre: d.rutina?.nombre ?? 'Gimnasio', ejercicios: d.rutina ? idsDeSesion(d.rutina).length : 0,
  subirPeso: ctx && d.rutina ? Object.keys(listosParaSubir({ ids: idsDeSesion(d.rutina), ...ctx })).length : 0,
  empezar: accionPlan(lunes, d.dia), corta: accionPlan(lunes, d.dia, true),
})

// ¿La versión corta de esta rutina se puede hacer hoy como extra? Sin choques con lo entrenado ayer ni con lo que toca
// mañana (H1, H2 y H7 del auditor) y sin piernas pesadas pegadas a un running largo.
export function extraRespetaDescanso(rutina, hoy, dias, workouts) {
  const ids = idsDeSesion(rutina, { corta: true })
  const extra = conResumen({ fecha: hoy, sesiones: [{ ejercicios: ids.map(id => ({ id, series: seriesDeRutina(rutina, id) ?? undefined })) }] })
  const vecino = (n) => {
    const fecha = addDays(hoy, n)
    const d = dias.find(x => x.fecha === fecha)
    const hechas = workouts.filter(w => w.type === 'fuerza' && w.date === fecha)
    return { tipo: d?.tipo, dia: conResumen({ fecha, sesiones: hechas.length ? hechas : n > 0 && d?.rutina ? [{ ids: d.rutina.ids, series: d.rutina.series }] : [] }) }
  }
  const [ayer, manana] = [vecino(-1), vecino(1)]
  if (extra.resumen.piernasPesado.length && [ayer, manana].some(x => x.tipo === 'running_largo')) return false
  // Con el extra, la espalda no puede quedar como principal 3 días seguidos (H2).
  const conEspalda = (dia) => !!dia.resumen.musculos.Espalda
  if (conEspalda(extra)) {
    let racha = 1
    for (let n = -1; conEspalda(vecino(n).dia); n--) racha++
    for (let n = 1; conEspalda(vecino(n).dia); n++) racha++
    if (racha > ESPALDA_MAX_SEGUIDOS) return false
  }
  return !conflictosPar(ayer.dia, extra).length && !conflictosPar(extra, manana.dia).length
}

// Estado de la tarjeta "Hoy":
//   sin_plan · armando · gimnasio · running · clase · extra · descanso · listo · pendiente.
export function estadoHoy({ plan, lunes, hoy, workouts = [], profile = null }) {
  const ctx = { workouts, today: hoy, profile }
  if (!hasSavedAnswers(plan)) return { estado: 'sin_plan' }
  const dias = diasPlan(plan, lunes, workouts)
  const d = dias?.find(x => x.fecha === hoy)
  if (!d) return { estado: 'armando' }
  const entrenoHoy = workouts.some(w => w.date === hoy && esReal(w))

  if (d.hecho || (d.tipo === 'descanso' && entrenoHoy)) {
    return { estado: 'listo', proxima: proxima(plan, lunes, hoy, dias, workouts) }
  }

  if (d.descansoSugerido) return { estado: 'descanso_sugerido' }
  if (d.revisar) return { estado: 'no_disponible', mensaje: AVISO_REVISION }
  if (d.noDisponible) return { estado: 'no_disponible', mensaje: MENSAJE_NO_DISPONIBLE }
  if (d.tipo === 'descanso' || d.tipo === 'extra') {
    // Un día de gimnasio anterior de esta semana sin hacer: se ofrece hoy (el más reciente).
    // Nunca uno anterior al inicio del plan (esos días no son del plan).
    const pend = dias.filter(x => x.fecha < hoy && !x.antesDelPlan && x.tipo === 'gimnasio' && !x.hecho && x.rutina).pop()
    if (pend) return { estado: 'pendiente', hoy: d.tipo, diaNombre: diaNombre(pend.dia), ...gimnasioDe(lunes, pend, ctx) }
  }

  switch (d.tipo) {
    case 'gimnasio':
      return { estado: 'gimnasio', caminata: !!d.caminata && !d.editado, ...gimnasioDe(lunes, d, ctx), armando: !d.rutina }
    case 'running':
    case 'running_largo':
      return {
        estado: 'running', titulo: tipoLabel(d.tipo), meta: null,
        registrar: accionCardio({ activity: 'Running', ...(d.tipo === 'running_largo' ? { runType: 'larga' } : {}) }),
      }
    case 'clase':
      return { estado: 'clase', titulo: d.claseTipo ? `Clase · ${d.claseTipo}` : 'Clase', registrar: accionClase(d.claseTipo) }
    case 'extra': {
      // "Gimnasio corto": versión corta de la próxima sesión de gimnasio pendiente o, si no hay, de la última de la semana,
      // entre las que respetan la recuperación (extraRespetaDescanso). Si ninguna, queda solo Running suave.
      const gims = dias.filter(x => x.tipo === 'gimnasio' && x.rutina && extraRespetaDescanso(x.rutina, hoy, dias, workouts))
      const g = gims.find(x => x.fecha > hoy && !x.hecho) ?? gims[gims.length - 1] ?? null
      return {
        estado: 'extra',
        gimnasioCorto: g ? accionPlan(lunes, g.dia, true, true) : null,
        runningSuave: accionCardio({ activity: 'Running', runType: 'suave' }),
      }
    }
    default:
      return { estado: 'descanso' }
  }
}

// Tira de la semana: 7 días con letra, tipo planificado (null sin plan), hecho y si hubo entrenamientos (detalle).
// pasado: anterior a hoy (se ve apagado). editable: ni pasado ni con entrenamientos ("Solo esta semana"). antesDelPlan:
// anterior al inicio del plan (sin ícono, sin apagado, ✓ si se entrenó; no es pasado ni editable). plan: el día
// de la semana guardada (rutina, caminata, claseTipo, editado) para la tarjeta del día y la semana desplegada.
export function tiraSemana({ plan, lunes, hoy, workouts = [] }) {
  const dias = hasSavedAnswers(plan) ? diasPlan(plan, lunes, workouts) : null
  return DIAS_SEMANA.map((dia, i) => {
    const fecha = addDays(lunes, i)
    const delDia = workouts.filter(w => w.date === fecha && esReal(w))
    const p = dias?.[i] ?? null
    const antes = !!p?.antesDelPlan
    return {
      dia, letra: LETRAS[i], fecha, esHoy: fecha === hoy, futuro: fecha > hoy, pasado: fecha < hoy && !antes, antesDelPlan: antes,
      editable: !antes && fecha >= hoy && delDia.length === 0, plan: p,
      tipo: p?.tipo ?? null,
      hecho: p && !antes ? (p.hecho || (p.tipo === 'descanso' && delDia.length > 0)) : delDia.length > 0,
      entrenamientos: delDia.length,
    }
  })
}

// Anillo "Esta semana". Con plan: sesiones planificadas hechas / planificadas (sin la extra); completo → dorado con 🏅;
// con la extra hecha además, ⭐. Los días anteriores al inicio del plan no cuentan. Sin plan: días entrenados sobre el
// objetivo semanal (como antes).
export function anilloSemana({ plan, lunes, workouts = [], diasEntrenados = 0, objetivo = 3 }) {
  const dias = hasSavedAnswers(plan) ? diasPlan(plan, lunes, workouts) : null
  if (!dias) return { conPlan: false, valor: diasEntrenados, total: Math.max(1, objetivo), unidad: 'días' }
  const planificados = dias.filter(esPlanificado)
  const valor = planificados.filter(d => d.hecho).length
  const total = planificados.length
  const completo = total > 0 && valor >= total
  return {
    conPlan: true, valor, total, unidad: valor === 1 ? 'sesión' : 'sesiones', completo,
    extra: completo && dias.some(d => d.tipo === 'extra' && d.hecho),
  }
}

// Planificadas de cada semana del plan, para el mínimo de la racha y las semanas cumplidas (computeStreak, `minimos`):
// { [lunes]: planificadas (sin Descanso ni Extra, y en la semana del inicio solo desde el inicio) } de cada semana
// guardada en data/plan.semanas, más la del inicio si no está guardada. Las semanas sin plan no aparecen (mínimo 3).
// Mantener el cómputo original de semanas antiguas cerradas sin migrarlas.
function cantidadPlanificada(dias, lunes, actual) {
  return dias.filter(d => esPlanificado(d) ||
    (lunes < actual && d.descansoSugerido && !d.descansoAplicado && !d.antesDelPlan)).length
}

export function minimosRacha(plan, actual = getWeekStartLocal()) {
  if (!hasSavedAnswers(plan)) return {}
  const lunesSet = new Set(Object.keys(semanasValidas(plan)))
  const delInicio = lunesDelInicio(inicioDelPlan(plan))
  if (delInicio) lunesSet.add(delInicio)
  const res = {}
  for (const lunes of [...lunesSet].sort()) {
    const dias = diasPlan(plan, lunes, [])
    if (dias) res[lunes] = cantidadPlanificada(dias, lunes, actual)
  }
  return res
}
// Sesiones planificadas de una semana (desde el inicio del plan en la primera): las del anillo, la racha y el resumen
// semanal. null sin plan.
export function planificadasSemana(plan, lunes) {
  if (!hasSavedAnswers(plan)) return null
  const dias = diasPlan(plan, lunes, [])
  return dias ? cantidadPlanificada(dias, lunes, getWeekStartLocal()) : null
}
