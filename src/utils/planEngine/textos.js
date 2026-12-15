import { formatKm } from '../format'
import { formatRitmo } from './ritmos'
import { RITMO_TEXTO_SIN_DATOS, ETIQUETA_LABEL } from './constantes'
import { kmCarreraLabel } from '../planAnswers'

// Textos de las pantallas del plan (/plan, /plan/plazo y la tarjeta del Inicio). Lenguaje simple: nunca nombres de
// fases ni términos técnicos (ver TERMINOS_PROHIBIDOS). Solo presentación: no cambia el plan.

// Términos que no pueden aparecer en los textos visibles de las pantallas del plan.
export const TERMINOS_PROHIBIDOS = ['base', 'construcción', 'pico', 'taper', 'fase', 'descarga', 'tempo', 'intervalos', 'zona', 'calidad', 'factibilidad', 'referencia']

// Ejercicios por sesión de gimnasio según respuestas.minutosPorSesion.
export const EJERCICIOS_POR_MINUTOS = { 30: 4, 45: 5, 60: 6, 75: 7, 90: 8 }

export const DISTANCIA_NOMBRE = {
  '42K': { nombre: 'Maratón', a: 'a la maratón', una: 'una maratón', tu: 'tu maratón' },
  '21K': { nombre: 'Media maratón', a: 'a la media maratón', una: 'una media maratón', tu: 'tu media maratón' },
  '10K': { nombre: '10K', a: 'al 10K', una: 'un 10K', tu: 'tu 10K' },
  '5K': { nombre: '5K', a: 'al 5K', una: 'un 5K', tu: 'tu 5K' },
}
export const nombreDistancia = (d, forma = 'nombre') => DISTANCIA_NOMBRE[d]?.[forma] ?? d ?? ''

// 'YYYY-MM-DD' → 'DD/MM' y 'DD/MM/AAAA'.
export const fechaCorta = (s) => { if (!s) return ''; const [, m, d] = s.split('-'); return `${d}/${m}` }
export const fechaLarga = (s) => (s ? s.split('-').reverse().join('/') : '')
const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
// 'YYYY-MM-DD' → 'sábado 07/03'.
export const diaYFecha = (s) => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number); return `${DIAS_SEMANA[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${fechaCorta(s)}` }

// Etiqueta de una semana para mostrar. La de una carrera intermedia lleva su nombre o su distancia: "Carrera: 10K".
export function etiquetaSemana(s) {
  if (!s?.etiqueta) return null
  if (s.etiqueta === 'carrera_intermedia') {
    const c = (s.corridas ?? []).find(x => x.tipo === 'carrera_intermedia')
    return `Carrera: ${String(c?.nombre ?? '').trim() || kmCarreraLabel(c?.km)}`
  }
  return ETIQUETA_LABEL[s.etiqueta] ?? null
}

// "entre 6:30 y 6:50 por km" o "a ritmo cómodo, que puedas hablar".
export const ritmoRango = (c) => (c?.ritmoMin && c?.ritmoMax
  ? `entre ${formatRitmo(c.ritmoMin)} y ${formatRitmo(c.ritmoMax)} por km`
  : RITMO_TEXTO_SIN_DATOS)

const PRINCIPALES = ['larga', 'competencia', 'practica_21k']
export const esPrincipal = (tipo) => PRINCIPALES.includes(tipo)
// Tipos de corrida para mostrar: los de las semanas pasadas del motor 1 (suave, tempo, intervalos, regenerativo,
// ritmo_carrera) se muestran como corrida corta.
export const tipoVisible = (tipo) => (esPrincipal(tipo) || tipo === 'caminar_trotar' || tipo === 'carrera_intermedia' ? tipo : 'corta')

// Sesiones de gimnasio de una semana (las semanas pasadas del motor 1 tienen fuerza en lugar de gimnasio).
export const gimnasioSemana = (s) => s?.gimnasio ?? { sesiones: s?.fuerza?.sesiones ?? 0, enfoque: s?.fuerza?.enfoque ?? null, combinadas: 0 }

function corridaSesion(c) {
  const tipo = tipoVisible(c.tipo)
  const km = Number(c.km) || 0
  if (tipo === 'caminar_trotar') return { tipo, km, titulo: `Caminar y trotar · ${c.minutos} min`, detalle: c.nota ?? '' }
  if (tipo === 'competencia') return { tipo, km, titulo: `Carrera · ${formatKm(km)}`, detalle: c.fecha ? `el ${fechaCorta(c.fecha)}` : '' }
  if (tipo === 'carrera_intermedia') {
    const nombre = String(c.nombre ?? '').trim()
    return {
      tipo, km, carreraId: c.carreraId ?? null, fecha: c.fecha ?? null,
      titulo: `Carrera · ${formatKm(km)}`,
      detalle: [diaYFecha(c.fecha), nombre].filter(Boolean).join(' · '),
      proxima: `Carrera ${kmCarreraLabel(km)} · ${diaYFecha(c.fecha)}`,
    }
  }
  const nombre = { corta: 'Corrida corta', larga: 'Corrida larga', practica_21k: '21K de práctica' }[tipo]
  return { tipo, km, titulo: `${nombre} · ${formatKm(km)}`, detalle: ritmoRango(c) }
}

// Sesiones de una semana, en orden: gimnasio, cortas (o caminar y trotar) y la larga (o la carrera, o el 21K de
// práctica). Cada una: { tipo, titulo, detalle, km?, combinada? }.
export function sesionesSemana(semana, respuestas) {
  const gym = gimnasioSemana(semana)
  const rutina = respuestas?.tipoRutina === 'split' ? 'Rutina dividida' : 'Rutina de cuerpo completo'
  const n = EJERCICIOS_POR_MINUTOS[respuestas?.minutosPorSesion]
  const out = []
  for (let i = 0; i < gym.sesiones; i++) {
    const combinada = i < (gym.combinadas ?? 0)
    out.push({ tipo: 'gimnasio', titulo: 'Gimnasio', detalle: `${rutina}${n ? ` · ${n} ejercicios` : ''}${combinada ? ' + corrida corta después' : ''}`, combinada })
  }
  const corridas = semana?.corridas ?? []
  for (const c of corridas) if (!esPrincipal(c.tipo) && c.tipo !== 'carrera_intermedia') out.push(corridaSesion(c))
  for (const c of corridas) if (c.tipo === 'carrera_intermedia') out.push({ ...corridaSesion(c), ...(semana.nota ? { nota: semana.nota } : {}) })
  for (const c of corridas) if (esPrincipal(c.tipo)) out.push(corridaSesion(c))
  return out
}

// Km de todas las corridas de la semana (con la carrera).
export const kmTotalSemana = (semana) => Math.round((semana?.corridas ?? []).reduce((a, c) => a + (Number(c.km) || 0), 0) * 10) / 10

// "3 gimnasio · corta 5 km · larga 12 km".
export function resumenSemanaCorto(semana) {
  const partes = []
  const gym = gimnasioSemana(semana).sesiones
  if (gym) partes.push(`${gym} gimnasio`)
  const corridas = (semana?.corridas ?? []).map(c => ({ ...c, tipo: tipoVisible(c.tipo) }))
  const caminar = corridas.filter(c => c.tipo === 'caminar_trotar')
  if (caminar.length) partes.push(`${caminar.length} × caminar y trotar ${caminar[0].minutos} min`)
  const cortas = corridas.filter(c => c.tipo === 'corta')
  if (cortas.length === 1) partes.push(`corta ${formatKm(cortas[0].km)}`)
  else if (cortas.length > 1) partes.push(`${cortas.length} cortas de ${formatKm(cortas[0].km)}`)
  for (const c of corridas) {
    if (c.tipo === 'larga') partes.push(`larga ${formatKm(c.km)}`)
    if (c.tipo === 'practica_21k') partes.push(`21K de práctica ${formatKm(c.km)}`)
    if (c.tipo === 'competencia') partes.push(`carrera ${formatKm(c.km)}`)
    if (c.tipo === 'carrera_intermedia') partes.push(`carrera ${kmCarreraLabel(c.km)}`)
  }
  return partes.join(' · ')
}
