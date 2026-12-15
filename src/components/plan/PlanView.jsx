import { ChevronLeft } from 'lucide-react'
import { mondayOf, addDays } from '../../utils/weeks'
import { faseLabel, etiquetaLabel, corridaTexto, gimnasioDe } from '../../utils/planEngine'
import { formatRitmo } from '../../utils/planEngine/ritmos'

const dm = (s) => { const [, m, d] = s.split('-'); return `${d}/${m}` }
const km = (n) => String(n).replace('.', ',')
const ENFOQUE = { pesada: 'pesada', mantenimiento: 'de mantenimiento', liviana: 'liviana' }
// Etiquetas destacadas (vista mínima; el rediseño de /plan viene en el paso siguiente).
const ETIQUETA_CLS = {
  liviana: 'bg-app-blue-light/15 text-app-blue-light border-app-blue-light/30',
  practica_21k: 'bg-app-gold/15 text-app-gold border-app-gold/30',
  bajamos: 'bg-app-purple/15 text-app-purple-light border-app-purple/30',
  carrera: 'bg-app-coral/15 text-app-coral border-app-coral/30',
  previa: 'bg-app-green-light/15 text-app-green-light border-app-green-light/30',
}

// Vista de solo lectura del plan (/plan): factibilidad arriba (y el aviso de riesgo) y la lista de semanas. La
// semana actual va resaltada y las pasadas, atenuadas.
export default function PlanView({ plan, today, onBack, onEditar }) {
  const f = plan?.factibilidad
  const semanas = plan?.semanas ?? []
  const lunesHoy = mondayOf(today)
  return (
    <div className="min-h-screen bg-app-bg">
      <div className="px-4 pt-6 pb-10 space-y-4">
        <div className="flex items-center gap-2">
          <button type="button" onClick={onBack} aria-label="Volver al Inicio" className="-ml-2 p-2 rounded-xl text-app-muted active:bg-white/5 shrink-0">
            <ChevronLeft size={24} />
          </button>
          <h1 className="text-3xl font-bold text-app-text min-w-0 break-words">Tu plan{f?.distancia ? ` · ${f.distancia}` : ''}</h1>
        </div>

        {f && (
          <div className="bg-app-surface rounded-2xl p-4 border border-white/5 space-y-1">
            <p className="text-app-text text-sm">
              <span className="font-semibold">{f.semanasDisponibles}</span> semanas hasta la carrera · mínimo seguro <span className="font-semibold">{f.semanasMinimas}</span>
            </p>
            <p className="text-app-muted text-xs">Larga de referencia {km(f.largaRef)} km · {km(f.kmSemanaRef)} km por semana{f.ritmoBase ? ` · ritmo base ${formatRitmo(f.ritmoBase)} /km` : ''}</p>
            <p className="text-app-muted text-xs">El plan apunta a terminar la carrera: corridas cortas y largas a ritmo cómodo.</p>
            {f.riesgo && (
              <p className="text-app-coral text-xs mt-2 min-w-0 break-words">
                Plan con riesgo: el plazo es más corto que el recomendado. Tu salida más larga llega a {km(f.picoKm)} km
                {f.faltaPicoKm > 0 ? ` y le faltan ${km(f.faltaPicoKm)} km a los ${km(f.objetivoLargaKm)} km recomendados` : ''}.
              </p>
            )}
          </div>
        )}

        <div className="space-y-2">
          {semanas.map(s => {
            const actual = s.lunes === lunesHoy
            const pasada = s.lunes < lunesHoy
            const etiqueta = etiquetaLabel(s.etiqueta)
            const gym = gimnasioDe(s)
            return (
              <div key={s.lunes} aria-current={actual ? 'true' : undefined}
                className={`rounded-xl px-3 py-2.5 border min-w-0 ${actual ? 'bg-app-purple/10 border-app-purple' : 'bg-app-surface border-white/5'} ${pasada ? 'opacity-50' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-app-text text-sm font-semibold">Semana {s.n} <span className="text-app-muted font-normal text-xs">· {dm(s.lunes)} – {dm(addDays(s.lunes, 6))}</span></p>
                    <p className="text-app-muted text-xs">{faseLabel(s.fase)}{actual ? ' · esta semana' : ''}</p>
                  </div>
                  {etiqueta && <span className={`shrink-0 max-w-[50%] text-right text-[11px] font-medium rounded-md px-2 py-0.5 border break-words ${ETIQUETA_CLS[s.etiqueta] ?? ''}`}>{etiqueta}</span>}
                </div>
                <ul className="mt-1.5 space-y-0.5">
                  {s.corridas.map((c, j) => (
                    <li key={j} className="text-app-text text-xs min-w-0 break-words">{corridaTexto(c)}{c.tipo === 'competencia' && c.fecha ? ` · el ${dm(c.fecha)}` : ''}</li>
                  ))}
                </ul>
                <p className="text-app-muted text-xs">
                  Gimnasio: {gym.sesiones}{gym.enfoque ? ` (${ENFOQUE[gym.enfoque] ?? gym.enfoque})` : ''}{gym.combinadas ? ` · ${gym.combinadas} con la corta después` : ''}
                </p>
              </div>
            )
          })}
        </div>

        <button type="button" onClick={onEditar} className="w-full text-app-muted text-xs underline py-2">Editar respuestas del plan</button>
      </div>
    </div>
  )
}
