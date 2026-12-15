import { ChevronLeft } from 'lucide-react'
import { mondayOf, addDays } from '../../utils/weeks'
import { largaDe } from '../../utils/planEngine/carrera'
import { faseLabel, calidadDe, corridaLabel } from '../../utils/planEngine'

const dm = (s) => { const [, m, d] = s.split('-'); return `${d}/${m}` }
const km = (n) => String(n).replace('.', ',')
const ENFOQUE = { pesada: 'pesada', mantenimiento: 'de mantenimiento', liviana: 'liviana' }
const TIPO_BADGE = {
  descarga: { label: 'Descarga', cls: 'bg-app-blue-light/15 text-app-blue-light border-app-blue-light/30' },
  taper: { label: 'Taper', cls: 'bg-app-purple/15 text-app-purple-light border-app-purple/30' },
  carrera: { label: 'Carrera', cls: 'bg-app-coral/15 text-app-coral border-app-coral/30' },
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
            <p className="text-app-muted text-xs">Larga de referencia {km(f.largaRef)} km · {km(f.kmSemanaRef)} km por semana · {f.corridasPorSemana} salidas por semana</p>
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
            const badge = TIPO_BADGE[s.tipo]
            const calidad = calidadDe(s)
            const larga = largaDe(s)
            const comp = s.corridas.find(c => c.tipo === 'competencia')
            return (
              <div key={s.lunes} aria-current={actual ? 'true' : undefined}
                className={`rounded-xl px-3 py-2.5 border min-w-0 ${actual ? 'bg-app-purple/10 border-app-purple' : 'bg-app-surface border-white/5'} ${pasada ? 'opacity-50' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-app-text text-sm font-semibold">Semana {s.n} <span className="text-app-muted font-normal text-xs">· {dm(s.lunes)} – {dm(addDays(s.lunes, 6))}</span></p>
                    <p className="text-app-muted text-xs">{faseLabel(s.fase)}{actual ? ' · esta semana' : ''}</p>
                  </div>
                  {badge && <span className={`shrink-0 text-[11px] font-medium rounded-md px-2 py-0.5 border ${badge.cls}`}>{badge.label}</span>}
                </div>
                <p className="text-app-text text-xs mt-1.5 min-w-0 break-words">
                  {s.fase === 'previa'
                    ? `${s.corridas.length} salidas: ${s.corridas[0].nota}`
                    : `${km(s.kmObjetivo)} km${larga ? ` · larga ${km(larga)} km` : ''}${comp ? ` · carrera ${km(comp.km)} km el ${dm(comp.fecha)}` : ''}`}
                </p>
                {calidad.length > 0 && <p className="text-app-muted text-xs min-w-0 break-words">Calidad: {calidad.map(corridaLabel).join(' · ')}</p>}
                {s.corridas.find(c => c.kmRitmo) && <p className="text-app-muted text-xs">{s.corridas.find(c => c.kmRitmo).nota}</p>}
                <p className="text-app-muted text-xs">Fuerza: {s.fuerza.sesiones} {s.fuerza.sesiones === 1 ? 'sesión' : 'sesiones'} {ENFOQUE[s.fuerza.enfoque] ?? s.fuerza.enfoque}</p>
                {s.hito && <p className="text-app-gold text-xs font-semibold mt-1">★ {s.hito}</p>}
              </div>
            )
          })}
        </div>

        <button type="button" onClick={onEditar} className="w-full text-app-muted text-xs underline py-2">Editar respuestas del plan</button>
      </div>
    </div>
  )
}
