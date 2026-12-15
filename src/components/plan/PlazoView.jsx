import { nombreDistancia, fechaLarga } from '../../utils/planEngine/textos'
import { formatKm } from '../../utils/format'

// Pantalla "plazo insuficiente" (/plan/plazo), en lenguaje simple: cuántas semanas hacen falta, cuántas quedan y las
// tres opciones. preview: el plan que daría "Seguir igual" (para mostrar hasta dónde llega la corrida más larga).
function Opcion({ titulo, nota, onClick, disabled, destacada = false }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className={`w-full text-left rounded-xl p-4 border min-w-0 transition-colors disabled:opacity-50 ${destacada ? 'bg-app-purple/15 border-app-purple' : 'bg-app-surface border-white/10'}`}>
      <p className="text-app-text text-sm font-semibold break-words">{titulo}</p>
      {nota && <p className="text-app-muted text-xs mt-0.5 break-words">{nota}</p>}
    </button>
  )
}

export default function PlazoView({ factibilidad: f, preview, busy = false, error = '', onFecha, onDistancia, onSeguir, onEditar }) {
  const op = f?.opciones ?? {}
  const pico = preview?.factibilidad?.picoKm
  return (
    <div className="min-h-screen bg-app-bg flex justify-center">
      <div className="w-full max-w-mobile flex flex-col px-6 py-8 gap-4">
        <div className="space-y-1">
          <h2 className="text-app-text text-xl font-bold break-words">Falta tiempo para {nombreDistancia(f.distancia, 'tu')}</h2>
          <p className="text-app-text text-sm break-words">
            Para llegar bien {nombreDistancia(f.distancia, 'a')} necesitás al menos {f.semanasMinimas} semanas y faltan {f.semanasDisponibles}.
          </p>
          <p className="text-app-muted text-xs">Elegí cómo seguir. Podés cambiarlo cuando quieras desde las respuestas del plan.</p>
        </div>

        {op.fechaSugerida && (
          <Opcion destacada titulo={`Cambiar la fecha al ${fechaLarga(op.fechaSugerida)}`} nota={`Con ${f.semanasMinimas} semanas llegás bien.`} onClick={onFecha} disabled={busy} />
        )}
        {op.distanciaIntermedia && (
          <Opcion titulo={`Hacer ${nombreDistancia(op.distanciaIntermedia, 'una')} en esa fecha`} nota="Te da el tiempo justo para prepararte bien." onClick={onDistancia} disabled={busy} />
        )}
        <Opcion
          titulo={pico != null ? `Seguir igual (tu corrida más larga va a llegar a ${formatKm(pico)})` : 'Seguir igual'}
          nota="Con más riesgo de lesión: el plan sube de a poco y no llega a la distancia recomendada."
          onClick={onSeguir} disabled={busy} />

        {error && <p className="text-app-coral text-xs">{error}</p>}
        <button type="button" onClick={onEditar} className="text-app-muted text-xs underline self-center py-2">Editar respuestas</button>
      </div>
    </div>
  )
}
