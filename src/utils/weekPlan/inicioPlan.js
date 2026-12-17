// Inicio alrededor del plan: tarjeta "Hoy", tira de la semana y anillo "Esta semana". Funciones PURAS sobre el plan
// guardado (semanas, sección "Mi semana"), los entrenamientos y la fecha. Ver LOGICA_TECNICA.md, sección "Inicio".
import { hasSavedAnswers, diaNombre, CLASES } from '../planAnswers.js'
import { REAL_WORKOUT_TYPES } from '../streak.js'
import { armarSemana } from './semana.js'
import { DIAS_SEMANA } from './propuesta.js'
import { addDays } from '../weeks.js'
import { semanaGuardada, diasDeLaSemana, tipoLabel, idsDeSesion } from './semanasPlan.js'

const NO_PLANIFICADOS = ['descanso', 'extra']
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

// Días de la semana guardada (o, si todavía no se armó, los de las respuestas sin rutina).
function diasPlan(plan, lunes, workouts) {
  const guardada = semanaGuardada(plan, lunes)
  if (guardada) return diasDeLaSemana(guardada, lunes, workouts)
  const s = armarSemana(plan?.respuestas, lunes)
  return s ? diasDeLaSemana({ dias: s.dias, rutinas: {}, ediciones: {} }, lunes, workouts) : null
}

// Texto corto de un día: la rutina si es de gimnasio y la tiene; si no, el tipo ("Clase · Strong").
export const textoDia = (d) => (d.tipo === 'gimnasio' && d.rutina?.nombre ? d.rutina.nombre
  : d.tipo === 'clase' && d.claseTipo ? `Clase · ${d.claseTipo}` : tipoLabel(d.tipo))

// Próxima sesión planificada sin hacer después de hoy (esta semana; si no queda, la primera de la semana que viene
// según las respuestas). null si no hay.
function proxima(plan, lunes, hoy, dias, workouts) {
  const resto = dias.find(d => d.fecha > hoy && !NO_PLANIFICADOS.includes(d.tipo) && !d.hecho)
  if (resto) return { dia: resto.dia, diaNombre: diaNombre(resto.dia), texto: textoDia(resto) }
  const sig = diasPlan(plan, addDays(lunes, 7), workouts)
  const d = sig?.find(x => !NO_PLANIFICADOS.includes(x.tipo))
  return d ? { dia: d.dia, diaNombre: diaNombre(d.dia), texto: textoDia(d) } : null
}

const gimnasioDe = (lunes, d) => ({
  dia: d.dia, nombre: d.rutina?.nombre ?? 'Gimnasio', ejercicios: d.rutina ? idsDeSesion(d.rutina).length : 0,
  empezar: accionPlan(lunes, d.dia), corta: accionPlan(lunes, d.dia, true),
})

// Estado de la tarjeta "Hoy":
//   sin_plan · armando · gimnasio · running · clase · extra · descanso · listo · pendiente.
export function estadoHoy({ plan, lunes, hoy, workouts = [] }) {
  if (!hasSavedAnswers(plan)) return { estado: 'sin_plan' }
  const dias = diasPlan(plan, lunes, workouts)
  const d = dias?.find(x => x.fecha === hoy)
  if (!d) return { estado: 'armando' }
  const entrenoHoy = workouts.some(w => w.date === hoy && esReal(w))

  if (d.hecho || (d.tipo === 'descanso' && entrenoHoy)) {
    return { estado: 'listo', proxima: proxima(plan, lunes, hoy, dias, workouts) }
  }

  if (d.tipo === 'descanso' || d.tipo === 'extra') {
    // Un día de gimnasio anterior de esta semana sin hacer: se ofrece hoy (el más reciente).
    const pend = dias.filter(x => x.fecha < hoy && x.tipo === 'gimnasio' && !x.hecho && x.rutina).pop()
    if (pend) return { estado: 'pendiente', hoy: d.tipo, diaNombre: diaNombre(pend.dia), ...gimnasioDe(lunes, pend) }
  }

  switch (d.tipo) {
    case 'gimnasio':
      return { estado: 'gimnasio', caminata: !!d.caminata && !d.editado, ...gimnasioDe(lunes, d), armando: !d.rutina }
    case 'running':
    case 'running_largo':
      return {
        estado: 'running', titulo: tipoLabel(d.tipo), meta: null,
        registrar: accionCardio({ activity: 'Running', ...(d.tipo === 'running_largo' ? { runType: 'larga' } : {}) }),
      }
    case 'clase':
      return { estado: 'clase', titulo: d.claseTipo ? `Clase · ${d.claseTipo}` : 'Clase', registrar: accionClase(d.claseTipo) }
    case 'extra': {
      // "Gimnasio corto": versión corta de la próxima sesión de gimnasio pendiente o, si no hay, de la última de la semana.
      const gims = dias.filter(x => x.tipo === 'gimnasio' && x.rutina)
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
// pasado: anterior a hoy (se ve apagado). editable: ni pasado ni con entrenamientos ("Solo esta semana"). plan: el día
// de la semana guardada (rutina, caminata, claseTipo, editado) para la tarjeta del día y la semana desplegada.
export function tiraSemana({ plan, lunes, hoy, workouts = [] }) {
  const dias = hasSavedAnswers(plan) ? diasPlan(plan, lunes, workouts) : null
  return DIAS_SEMANA.map((dia, i) => {
    const fecha = addDays(lunes, i)
    const delDia = workouts.filter(w => w.date === fecha && esReal(w))
    const p = dias?.[i] ?? null
    return {
      dia, letra: LETRAS[i], fecha, esHoy: fecha === hoy, futuro: fecha > hoy, pasado: fecha < hoy,
      editable: fecha >= hoy && delDia.length === 0, plan: p,
      tipo: p?.tipo ?? null,
      hecho: p ? (p.hecho || (p.tipo === 'descanso' && delDia.length > 0)) : delDia.length > 0,
      entrenamientos: delDia.length,
    }
  })
}

// Anillo "Esta semana". Con plan: sesiones planificadas hechas / planificadas (sin la extra); completo → dorado con 🏅;
// con la extra hecha además, ⭐. Sin plan: días entrenados sobre el objetivo semanal (como antes).
export function anilloSemana({ plan, lunes, workouts = [], diasEntrenados = 0, objetivo = 3 }) {
  const dias = hasSavedAnswers(plan) ? diasPlan(plan, lunes, workouts) : null
  if (!dias) return { conPlan: false, valor: diasEntrenados, total: Math.max(1, objetivo), unidad: 'días' }
  const planificados = dias.filter(d => !NO_PLANIFICADOS.includes(d.tipo))
  const valor = planificados.filter(d => d.hecho).length
  const total = planificados.length
  const completo = total > 0 && valor >= total
  return {
    conPlan: true, valor, total, unidad: valor === 1 ? 'sesión' : 'sesiones', completo,
    extra: completo && dias.some(d => d.tipo === 'extra' && d.hecho),
  }
}
