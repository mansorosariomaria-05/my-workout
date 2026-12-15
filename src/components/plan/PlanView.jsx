import { ChevronLeft, ChevronDown, Check } from 'lucide-react'
import { mondayOf, addDays, daysBetween } from '../../utils/weeks'
import { etiquetaLabel } from '../../utils/planEngine'
import { progresoSemana } from '../../utils/planEngine/progresoSemana'
import { sesionesSemana, resumenSemanaCorto, kmTotalSemana, nombreDistancia, fechaCorta, fechaLarga } from '../../utils/planEngine/textos'
import { formatKm } from '../../utils/format'

export const ETIQUETA_CLS = {
  liviana: 'bg-app-blue-light/15 text-app-blue-light border-app-blue-light/30',
  practica_21k: 'bg-app-gold/15 text-app-gold border-app-gold/30',
  bajamos: 'bg-app-purple/15 text-app-purple-light border-app-purple/30',
  carrera: 'bg-app-coral/15 text-app-coral border-app-coral/30',
  previa: 'bg-app-green-light/15 text-app-green-light border-app-green-light/30',
}

export function EtiquetaChip({ etiqueta, className = '' }) {
  const texto = etiquetaLabel(etiqueta)
  if (!texto) return null
  return <span className={`inline-block max-w-full text-[11px] font-medium leading-tight rounded-md px-2 py-0.5 border break-words ${ETIQUETA_CLS[etiqueta] ?? ''} ${className}`}>{texto}</span>
}

// Lista de sesiones de una semana. Con conCirculo, cada fila lleva un círculo que se tilda cuando está hecha.
export function SesionesLista({ sesiones, conCirculo = false }) {
  return (
    <ul className="space-y-2">
      {sesiones.map((s, i) => (
        <li key={i} className="flex items-start gap-3 min-w-0">
          {conCirculo && (
            <span role="img" aria-label={s.hecha ? 'Hecha' : 'Pendiente'}
              className={`mt-0.5 shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center ${s.hecha ? 'bg-app-green border-app-green' : 'border-white/25'}`}>
              {s.hecha && <Check size={12} strokeWidth={3} className="text-app-bg" />}
            </span>
          )}
          <div className="min-w-0">
            <p className={`text-sm font-medium break-words ${s.hecha ? 'text-app-muted line-through' : 'text-app-text'}`}>{s.titulo}</p>
            {s.detalle && <p className="text-app-muted text-xs break-words">{s.detalle}</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}

const pie = (semana) => `Los demás días: descanso · ${formatKm(kmTotalSemana(semana))} en total`

function BarraProgreso({ semanas, today, fechaCarrera }) {
  const inicio = semanas[0].lunes
  const total = Math.max(1, daysBetween(inicio, fechaCarrera))
  const pos = (d) => `${Math.min(100, Math.max(0, (daysBetween(inicio, d) / total) * 100))}%`
  const hito = semanas.find(s => s.etiqueta === 'practica_21k')
  const hitoFecha = hito ? addDays(hito.lunes, 6) : null
  return (
    <div className="space-y-2">
      <div className="px-1.5">
        <div className="relative h-2 rounded-full bg-white/10" role="img"
          aria-label={`Hoy, ${fechaCorta(today)}${hito ? `; 21K de práctica, ${fechaCorta(hitoFecha)}` : ''}; carrera, ${fechaCorta(fechaCarrera)}`}>
          <div className="absolute inset-y-0 left-0 rounded-full bg-app-purple" style={{ width: pos(today) }} />
          {hito && <span className="absolute top-1/2 w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-app-gold border-2 border-app-surface" style={{ left: pos(hitoFecha) }} />}
          <span className="absolute top-1/2 w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-app-coral border-2 border-app-surface" style={{ left: '100%' }} />
          <span className="absolute top-1/2 w-1 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-app-text" style={{ left: pos(today) }} />
        </div>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-app-muted">
        <span className="flex items-center gap-1"><span className="w-1 h-3 rounded-full bg-app-text" />Hoy</span>
        {hito && <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-app-gold" />21K de práctica · {fechaCorta(hitoFecha)}</span>}
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-app-coral" />Carrera · {fechaCorta(fechaCarrera)}</span>
      </div>
    </div>
  )
}

function faltanTexto(today, fechaCarrera) {
  const dias = daysBetween(today, fechaCarrera)
  if (dias < 0) return `La carrera fue el ${fechaLarga(fechaCarrera)}`
  if (mondayOf(today) === mondayOf(fechaCarrera)) return `La carrera es esta semana · el ${fechaLarga(fechaCarrera)}`
  const n = Math.ceil(dias / 7)
  return `${n === 1 ? 'Falta 1 semana' : `Faltan ${n} semanas`} · carrera el ${fechaLarga(fechaCarrera)}`
}

// Fila plegable de una semana (próximas y anteriores): al tocarla se despliega su lista de sesiones, sin círculos.
function SemanaFila({ semana, respuestas, derecha }) {
  return (
    <details className="group bg-app-surface rounded-xl border border-white/5 min-w-0">
      <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer px-3 py-2.5 flex items-start justify-between gap-2 min-w-0">
        <div className="min-w-0">
          <p className="text-app-text text-sm font-semibold">Sem {semana.n} · {fechaCorta(semana.lunes)}</p>
          <p className="text-app-muted text-xs break-words">{derecha ?? resumenSemanaCorto(semana)}</p>
          {semana.etiqueta && <EtiquetaChip etiqueta={semana.etiqueta} className="mt-1" />}
        </div>
        <ChevronDown size={18} className="shrink-0 mt-0.5 text-app-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-3 pb-3 pt-1 border-t border-white/5 space-y-2">
        <SesionesLista sesiones={sesionesSemana(semana, respuestas)} />
        <p className="text-app-muted text-xs">{pie(semana)}</p>
      </div>
    </details>
  )
}

// Pantalla /plan: encabezado (distancia, semanas que faltan y barra de progreso), la tarjeta "Esta semana" con lo que
// toca y lo hecho, las próximas semanas y, plegadas al final, las anteriores. Solo lectura.
export default function PlanView({ plan, today, workouts = [], onBack, onEditar }) {
  const f = plan?.factibilidad ?? {}
  const respuestas = plan?.respuestas ?? null
  const semanas = plan?.semanas ?? []
  const lunesHoy = mondayOf(today)
  const actual = semanas.find(s => s.lunes === lunesHoy) ?? null
  const proximas = semanas.filter(s => s.lunes > lunesHoy)
  const anteriores = semanas.filter(s => s.lunes < lunesHoy).reverse()
  const fechaCarrera = f.fechaCarrera ?? respuestas?.fechaObjetivo ?? null
  const progreso = actual ? progresoSemana(actual, workouts, respuestas) : null

  return (
    <div className="min-h-screen bg-app-bg">
      <div className="px-4 pt-6 pb-10 space-y-4">
        <div className="flex items-center gap-2 min-w-0">
          <button type="button" onClick={onBack} aria-label="Volver al Inicio" className="-ml-2 p-2 rounded-xl text-app-muted active:bg-white/5 shrink-0">
            <ChevronLeft size={24} />
          </button>
          <h1 className="text-2xl font-bold text-app-text min-w-0 break-words">Tu plan{f.distancia ? ` · ${nombreDistancia(f.distancia)}` : ''}</h1>
        </div>

        {fechaCarrera && semanas.length > 0 && (
          <div className="bg-app-surface rounded-2xl p-4 border border-white/5 space-y-3">
            <p className="text-app-text text-sm">{faltanTexto(today, fechaCarrera)}</p>
            <BarraProgreso semanas={semanas} today={today} fechaCarrera={fechaCarrera} />
            {f.riesgo && f.picoKm != null && (
              <p className="text-app-coral text-xs break-words">Plan con poco tiempo: tu corrida más larga va a llegar a {formatKm(f.picoKm)}</p>
            )}
          </div>
        )}

        {actual && (
          <section aria-label="Esta semana" className="rounded-2xl p-4 border border-app-purple bg-app-purple/10 space-y-3 min-w-0">
            <div className="flex items-start justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <h2 className="text-app-text text-lg font-bold">Esta semana</h2>
                {actual.etiqueta && <EtiquetaChip etiqueta={actual.etiqueta} className="mt-1" />}
              </div>
              <p className="shrink-0 text-app-text text-sm font-semibold">{progreso.hechas} de {progreso.total} hechas</p>
            </div>
            <SesionesLista sesiones={progreso.sesiones} conCirculo />
            <p className="text-app-muted text-xs">{pie(actual)}</p>
          </section>
        )}

        {proximas.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-app-text text-base font-semibold">Próximas semanas</h2>
            {proximas.map(s => <SemanaFila key={s.lunes} semana={s} respuestas={respuestas} />)}
          </div>
        )}

        {anteriores.length > 0 && (
          <details className="group min-w-0">
            <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer flex items-center justify-between gap-2 py-1">
              <h2 className="text-app-text text-base font-semibold">Semanas anteriores</h2>
              <ChevronDown size={18} className="shrink-0 text-app-muted transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-2 pt-2">
              {anteriores.map(s => {
                const p = progresoSemana(s, workouts, respuestas)
                return <SemanaFila key={s.lunes} semana={s} respuestas={respuestas} derecha={`${p.hechas} de ${p.total} hechas`} />
              })}
            </div>
          </details>
        )}

        <button type="button" onClick={onEditar} className="w-full text-app-muted text-xs underline py-2">Editar respuestas del plan</button>
      </div>
    </div>
  )
}
