import { useState } from 'react'
import DiaDetalleModal from './DiaDetalle'

// Ícono chico del tipo planificado de cada día (tira de la semana del Inicio).
export const ICONO_TIPO = {
  gimnasio: '🏋️', running: '🏃', running_largo: '🛣️', clase: '🧘', extra: '➕', descanso: '💤',
}

// Tira de la semana: 7 días (L M X J V S D) con el ícono del tipo planificado y ✓ si está hecho; hoy resaltado.
// Sin plan (tipo null) solo marca los días entrenados. Tocar un día con entrenamientos abre su detalle.
// dias: tiraSemana() (utils/weekPlan/inicioPlan.js).
export default function SemanaTira({ dias, workouts }) {
  const [fecha, setFecha] = useState(null)
  return (
    <>
      <div className="mx-4 px-1.5 py-2 rounded-2xl border border-white/[0.06] grid grid-cols-7 gap-0.5" style={{ backgroundColor: 'rgba(255,255,255,0.03)' }}>
        {dias.map(d => {
          const tocable = d.entrenamientos > 0
          return (
            <button
              key={d.dia}
              type="button"
              disabled={!tocable}
              onClick={() => tocable && setFecha(d.fecha)}
              aria-label={`${d.letra}${d.hecho ? ' hecho' : ''}`}
              className={`min-w-0 flex flex-col items-center gap-0.5 py-1 rounded-xl ${d.esHoy ? 'bg-app-purple/20 ring-1 ring-app-purple' : ''} ${tocable ? 'active:scale-95' : 'cursor-default'}`}
            >
              <span className={`text-[10px] font-semibold ${d.esHoy ? 'text-app-purple-light' : 'text-app-muted'}`}>{d.letra}</span>
              <span className={`text-sm leading-none h-4 ${d.futuro && !d.hecho ? 'opacity-60' : ''}`} aria-hidden="true">
                {d.tipo ? ICONO_TIPO[d.tipo] ?? '·' : (d.hecho ? '' : '·')}
              </span>
              <span className={`text-[10px] leading-none h-3 font-bold ${d.hecho ? 'text-app-green-light' : 'text-transparent'}`}>
                {d.hecho ? '✓' : '·'}
              </span>
            </button>
          )
        })}
      </div>
      <DiaDetalleModal fecha={fecha} workouts={workouts} onClose={() => setFecha(null)} />
    </>
  )
}
