import { mondayOf } from '../weeks'
import { planCarrera, largaDe } from './carrera'
import { FASE_LABEL, TIPOS_CALIDAD, CORRIDA_LABEL } from './constantes'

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
  return { estado: resultado.estado, factibilidad: resultado.factibilidad, semanas: resultado.semanas }
}

// "Seguir igual" (aceptaRiesgo) vale para una fecha y una distancia: si cambia alguna, se vuelve a preguntar.
export const reiniciaRiesgo = (anterior, nuevas) =>
  !!nuevas?.aceptaRiesgo && (anterior?.fechaObjetivo !== nuevas.fechaObjetivo || anterior?.carrera?.distancia !== nuevas.carrera?.distancia)

export const tienePlanGenerado = (plan) => plan?.estado === 'generado' && Array.isArray(plan.semanas) && plan.semanas.length > 0

export const indiceSemanaActual = (plan, today) => (plan?.semanas ?? []).findIndex(s => s.lunes === mondayOf(today))

const km = (n) => String(n).replace('.', ',')

export const faseLabel = (fase) => FASE_LABEL[fase] ?? fase
export const fuerzaTexto = (f) => (f?.sesiones ? `${f.sesiones} fuerza` : 'sin fuerza')
export const calidadDe = (semana) => (semana?.corridas ?? []).filter(c => TIPOS_CALIDAD.includes(c.tipo))
export const corridaLabel = (c) => `${CORRIDA_LABEL[c.tipo] ?? c.tipo} ${km(c.km)} km`

// "N km · larga X km · 2 fuerza" (fase previa y semana de la carrera tienen su propio texto).
export function resumenSemana(s) {
  if (!s) return ''
  if (s.fase === 'previa') return `${s.corridas.length} salidas de caminata y trote · ${fuerzaTexto(s.fuerza)}`
  if (s.tipo === 'carrera') {
    const comp = s.corridas.find(c => c.tipo === 'competencia')
    return `Carrera ${comp ? km(comp.km) + ' km' : ''} · ${km(s.kmObjetivo)} km más · ${fuerzaTexto(s.fuerza)}`
  }
  return `${km(s.kmObjetivo)} km · larga ${km(largaDe(s))} km · ${fuerzaTexto(s.fuerza)}`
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

export { planCarrera, largaDe }
