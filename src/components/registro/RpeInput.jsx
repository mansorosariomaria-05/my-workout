// Esfuerzo de la sesión (RPE), opcional, en cardio y clase. value: 1-10 o null ("sin marcar"). Es distinto del
// cansancio general (FatigueInput, fatigue): mide lo exigente que fue la sesión, no cómo llegaste. Mismo estilo que
// FatigueInput, con la guía de la escala según el valor elegido (rpeGuide).
import { rpeGuide } from '../../utils/optionalFields'

const SCALE = Array.from({ length: 10 }, (_, i) => i + 1)

const toneOf = (n) =>
  n <= 4 ? { text: 'text-app-green-light', pill: 'bg-app-green/20 text-app-green-light', on: 'bg-app-green border-app-green-light' }
  : n <= 7 ? { text: 'text-app-amber', pill: 'bg-app-amber/20 text-app-amber', on: 'bg-app-amber/30 border-app-amber' }
  : { text: 'text-app-coral', pill: 'bg-app-coral/20 text-app-coral', on: 'bg-app-coral/30 border-app-coral' }

export default function RpeInput({ value, onChange }) {
  const marked = value != null
  const tone = marked ? toneOf(value) : null

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-2">
        <p className="text-app-muted text-sm">
          Esfuerzo de la sesión <span className="text-app-muted/70 text-xs">· Opcional</span>
        </p>
        {marked
          ? <span className={`font-bold text-lg ${tone.text}`}>{value}/10</span>
          : <span className="text-app-muted text-sm italic">Sin marcar</span>}
      </div>

      <div role="group" aria-label="Esfuerzo de la sesión del 1 al 10" className="grid grid-cols-5 gap-2">
        {SCALE.map(n => (
          <button key={n} type="button" aria-pressed={value === n} onClick={() => onChange(value === n ? null : n)}
            className={`rounded-xl border py-2.5 text-sm font-semibold transition-colors ${
              value === n ? `${tone.on} text-white`
                : marked ? 'border-white/10 bg-app-surface text-app-muted'
                : 'border-dashed border-white/15 text-app-muted'
            }`}>
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between gap-1 text-app-muted text-xs mt-1">
        <span>Fácil (1-4)</span>
        <span>Moderado (5-7)</span>
        <span>Duro (8-10)</span>
      </div>

      {marked ? (
        <div className="mt-2 flex flex-col items-center gap-1.5">
          <span className={`text-xs px-3 py-1 rounded-full font-medium text-center max-w-full min-w-0 break-words ${tone.pill}`}>{rpeGuide(value)}</span>
          <button type="button" onClick={() => onChange(null)} className="text-xs text-app-muted underline py-1">Quitar marca</button>
        </div>
      ) : (
        <p className="mt-2 text-center text-xs text-app-muted/70">¿Qué tan exigente fue? Tocá un número si querés registrarlo.</p>
      )}
    </div>
  )
}
