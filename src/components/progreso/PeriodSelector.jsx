import { useEffect, useRef } from 'react'
import { VIEW_PERIODS } from '../../utils/viewPeriod'

// Chips de período con scroll horizontal. Lo usan Progreso y la pantalla de running.
export default function PeriodSelector({ value, onChange }) {
  const ref = useRef(null)

  // El chip elegido queda a la vista (sin mover el scroll vertical de la página).
  useEffect(() => {
    const list = ref.current
    const chip = list?.querySelector('[aria-checked="true"]')
    if (chip) list.scrollLeft = chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2
  }, [value])

  return (
    <div ref={ref} role="radiogroup" aria-label="Período"
      className="relative -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {VIEW_PERIODS.map(p => {
        const active = p.key === value
        return (
          <button key={p.key} type="button" role="radio" aria-checked={active} onClick={() => onChange(p.key)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
              active ? 'border-app-purple-light/60 bg-app-purple/25 text-app-purple-light' : 'border-white/[0.06] bg-app-surface text-app-muted'
            }`}>
            {p.label}
          </button>
        )
      })}
    </div>
  )
}
