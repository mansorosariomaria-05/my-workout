// Cansancio general, opcional. value: 1-10 o null ("sin marcar"). Son botones y no un deslizador porque un deslizador
// siempre muestra un valor. Tocar el número elegido, o "Quitar marca", vuelve a "sin marcar".
const SCALE = Array.from({ length: 10 }, (_, i) => i + 1)

const levelOf = (n) =>
  n <= 4 ? { label: 'Nivel Bajo', text: 'text-app-green-light', pill: 'bg-app-green/20 text-app-green-light', on: 'bg-app-green border-app-green-light' }
  : n <= 7 ? { label: 'Nivel Intermedio', text: 'text-app-amber', pill: 'bg-app-amber/20 text-app-amber', on: 'bg-app-amber/30 border-app-amber' }
  : { label: 'Nivel Alto', text: 'text-app-coral', pill: 'bg-app-coral/20 text-app-coral', on: 'bg-app-coral/30 border-app-coral' }

export default function FatigueInput({ value, onChange }) {
  const marked = value != null
  const level = marked ? levelOf(value) : null

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-2">
        <p className="text-app-muted text-sm">
          Cansancio general <span className="text-app-muted/70 text-xs">· Opcional</span>
        </p>
        {marked
          ? <span className={`font-bold text-lg ${level.text}`}>{value}/10</span>
          : <span className="text-app-muted text-sm italic">Sin marcar</span>}
      </div>

      <div role="group" aria-label="Cansancio del 1 al 10" className="grid grid-cols-5 gap-2">
        {SCALE.map(n => (
          <button key={n} type="button" aria-pressed={value === n} onClick={() => onChange(value === n ? null : n)}
            className={`rounded-xl border py-2.5 text-sm font-semibold transition-colors ${
              value === n ? `${level.on} text-white`
                : marked ? 'border-white/10 bg-app-surface text-app-muted'
                : 'border-dashed border-white/15 text-app-muted'
            }`}>
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between gap-1 text-app-muted text-xs mt-1">
        <span>Bajo (1-4)</span>
        <span>Intermedio (5-7)</span>
        <span>Alto (8-10)</span>
      </div>

      {marked ? (
        <div className="mt-2 flex items-center justify-center gap-3">
          <span className={`text-xs px-3 py-1 rounded-full font-medium ${level.pill}`}>{level.label}</span>
          <button type="button" onClick={() => onChange(null)} className="text-xs text-app-muted underline py-1">Quitar marca</button>
        </div>
      ) : (
        <p className="mt-2 text-center text-xs text-app-muted/70">Tocá un número si querés registrarlo.</p>
      )}
    </div>
  )
}
