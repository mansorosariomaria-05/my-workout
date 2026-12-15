import { mondayOf } from '../weeks'
import { planCarrera, largaDe } from './carrera'
import { FASE_LABEL, CORRIDA_LABEL, ETIQUETA_LABEL, MOTOR_VERSION } from './constantes'
import { ritmoTexto } from './ritmos'

// Punto de entrada del motor. Solo el objetivo principal "carrera" tiene motor por ahora: para los demás devuelve
// { estado: 'respuestas' } (no se genera nada). Puro: today llega como parámetro.
export function generarPlan({ respuestas, workouts, today, previo = null }) {
  if (respuestas?.objetivoPrincipal !== 'carrera' || !respuestas?.carrera?.distancia || !respuestas?.fechaObjetivo) {
    return { estado: 'respuestas' }
  }
  return planCarrera({ respuestas, workouts, today, previo })
}

// Campos que escribe la generación en users/{uid}/data/plan (con merge). Nunca incluye respuestas, así generar no
// borra las respuestas; sin motor solo marca el estado y deja semanas y factibilidad como estaban.
export function planGeneradoDoc(resultado) {
  if (resultado?.estado !== 'generado' && resultado?.estado !== 'plazo_insuficiente') return { estado: 'respuestas' }
  return { estado: resultado.estado, motorVersion: MOTOR_VERSION, factibilidad: resultado.factibilidad, semanas: resultado.semanas }
}

// ¿Hay que (re)generar el plan guardado? Carrera sin plan generado todavía, o generado con otra versión del motor.
export function necesitaRegenerar(plan) {
  const r = plan?.respuestas
  if (r?.objetivoPrincipal !== 'carrera' || !r.carrera?.distancia || !r.fechaObjetivo) return false
  if (plan.estado !== 'generado' && plan.estado !== 'plazo_insuficiente') return true
  return plan.motorVersion !== MOTOR_VERSION
}

// "Seguir igual" (aceptaRiesgo) vale para una fecha y una distancia: si cambia alguna, se vuelve a preguntar.
export const reiniciaRiesgo = (anterior, nuevas) =>
  !!nuevas?.aceptaRiesgo && (anterior?.fechaObjetivo !== nuevas.fechaObjetivo || anterior?.carrera?.distancia !== nuevas.carrera?.distancia)

export const tienePlanGenerado = (plan) => plan?.estado === 'generado' && Array.isArray(plan.semanas) && plan.semanas.length > 0

export const indiceSemanaActual = (plan, today) => (plan?.semanas ?? []).findIndex(s => s.lunes === mondayOf(today))

const km = (n) => String(n).replace('.', ',')

export const faseLabel = (fase) => FASE_LABEL[fase] ?? fase
export const etiquetaLabel = (e) => (e ? ETIQUETA_LABEL[e] ?? null : null)
// Las semanas pasadas de planes viejos (motor 1) tienen fuerza en lugar de gimnasio.
export const gimnasioDe = (s) => s?.gimnasio ?? (s?.fuerza ? { sesiones: s.fuerza.sesiones, enfoque: s.fuerza.enfoque, combinadas: 0 } : { sesiones: 0, enfoque: null, combinadas: 0 })
export const gimnasioTexto = (s) => `gimnasio ${gimnasioDe(s).sesiones}`
// "Corrida corta 5,5 km · 6:30–6:50 /km" (tipos viejos: el nombre tal cual).
export const corridaTexto = (c) => {
  const nombre = CORRIDA_LABEL[c.tipo] ?? c.tipo
  if (c.tipo === 'caminar_trotar') return `${nombre} · ${c.nota ?? `${c.minutos} min`}`
  if (c.tipo === 'competencia') return `${nombre} ${km(c.km)} km`
  return `${nombre} ${km(c.km)} km · ${ritmoTexto(c)}`
}

// Resumen de una semana para la tarjeta del Inicio.
export function resumenSemana(s) {
  if (!s) return ''
  const gym = gimnasioTexto(s)
  if (s.fase === 'previa') return `${s.corridas.length} de caminar y trotar · ${gym}`
  const cortas = s.corridas.filter(c => c.tipo === 'corta')
  const cortaTxt = cortas.length ? ` · ${cortas.length > 1 ? `${cortas.length} cortas de` : 'corta'} ${km(cortas[0].km)} km` : ''
  if (s.tipo === 'carrera') {
    const comp = s.corridas.find(c => c.tipo === 'competencia')
    return `Carrera ${comp ? km(comp.km) + ' km' : ''}${cortaTxt} · ${gym}`
  }
  return `Larga ${km(largaDe(s))} km${cortaTxt} · ${gym}`
}

// Estado de la tarjeta del Inicio.
//  vacio: sin respuestas · pronto: el objetivo principal no es carrera · preparacion: carrera sin plan generado
//  plazo: plazo insuficiente · semana: semana actual del plan · terminado: la carrera ya pasó
export function estadoTarjetaPlan(plan, today) {
  const r = plan?.respuestas
  if (!r?.objetivoPrincipal) return { kind: 'vacio' }
  if (r.objetivoPrincipal !== 'carrera') return { kind: 'pronto' }
  if (plan.estado === 'plazo_insuficiente') return { kind: 'plazo' }
  if (!tienePlanGenerado(plan)) return { kind: 'preparacion' }
  const i = indiceSemanaActual(plan, today)
  if (i >= 0) return { kind: 'semana', index: i, semana: plan.semanas[i], total: plan.semanas.length, riesgo: !!plan.factibilidad?.riesgo }
  const ultima = plan.semanas[plan.semanas.length - 1]
  if (mondayOf(today) > ultima.lunes) return { kind: 'terminado' }
  return { kind: 'preparacion' }
}

export { planCarrera, largaDe, MOTOR_VERSION }
