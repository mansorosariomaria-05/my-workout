import { WEEK_REASONS } from '../../utils/streakView'

// Selector del motivo de una semana sin entrenar: lo usan la pregunta de Inicio y el historial de rachas.
// disabled: hay una respuesta guardándose · selected: motivo ya guardado · failed: el último guardado falló.
export default function WeekReasonButtons({ onPick, disabled, selected, failed }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {WEEK_REASONS.map(({ key, icon, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => onPick(key)}
            disabled={disabled}
            aria-pressed={selected === undefined ? undefined : selected === key}
            className={`flex flex-col items-center gap-1.5 py-4 px-2 rounded-2xl border bg-app-bg text-app-muted hover:border-app-purple/40 active:scale-95 transition-all disabled:opacity-40 ${selected === key ? 'border-app-purple' : 'border-white/10'}`}
          >
            <span className="text-2xl">{icon}</span>
            <span className="text-xs font-medium text-app-text text-center leading-tight">{label}</span>
          </button>
        ))}
      </div>
      {failed && <p className="text-app-amber text-xs text-center">No se pudo guardar. Probá de nuevo.</p>}
    </>
  )
}
