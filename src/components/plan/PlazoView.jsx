import Button from '../ui/Button'

const fecha = (s) => (s ? s.split('-').reverse().join('/') : '')
const km = (n) => String(n).replace('.', ',')

// Pantalla "plazo insuficiente": semanas mínimas seguras vs disponibles y las tres opciones. preview: el plan que
// daría "Seguir igual" (para mostrar la larga alcanzable).
export default function PlazoView({ factibilidad: f, preview, busy = false, error = '', onFecha, onDistancia, onSeguir, onEditar }) {
  const op = f?.opciones ?? {}
  const pico = preview?.factibilidad?.picoKm
  const falta = preview?.factibilidad?.faltaPicoKm
  return (
    <div className="min-h-screen bg-app-bg flex justify-center">
      <div className="w-full max-w-mobile flex flex-col px-6 py-8 gap-4">
        <div>
          <h2 className="text-app-text text-xl font-bold mb-1">El plazo es corto para tu {f.distancia}</h2>
          <p className="text-app-muted text-sm">Elegí cómo seguir. Podés cambiarlo cuando quieras desde las respuestas del plan.</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-app-surface rounded-xl px-3 py-3 border border-white/5 min-w-0">
            <p className="text-app-text text-2xl font-bold">{f.semanasMinimas}</p>
            <p className="text-app-muted text-xs">semanas mínimas seguras</p>
          </div>
          <div className="bg-app-surface rounded-xl px-3 py-3 border border-app-coral/30 min-w-0">
            <p className="text-app-coral text-2xl font-bold">{f.semanasDisponibles}</p>
            <p className="text-app-muted text-xs">semanas hasta tu carrera</p>
          </div>
        </div>

        {op.fechaSugerida && (
          <div className="bg-app-surface rounded-xl p-4 border border-white/5 space-y-2">
            <p className="text-app-text text-sm font-semibold">Cambiar la fecha al {fecha(op.fechaSugerida)}</p>
            <p className="text-app-muted text-xs">Con {f.semanasMinimas} semanas el plan respeta todas las reglas.</p>
            <Button size="md" className="w-full" disabled={busy} onClick={onFecha}>Usar esta fecha</Button>
          </div>
        )}

        {op.distanciaIntermedia && (
          <div className="bg-app-surface rounded-xl p-4 border border-white/5 space-y-2">
            <p className="text-app-text text-sm font-semibold">Pasar a {op.distanciaIntermedia}</p>
            <p className="text-app-muted text-xs">Entra en tu plazo actual, con la misma fecha.</p>
            <Button size="md" variant="secondary" className="w-full" disabled={busy} onClick={onDistancia}>Cambiar a {op.distanciaIntermedia}</Button>
          </div>
        )}

        <div className="bg-app-surface rounded-xl p-4 border border-app-coral/20 space-y-2">
          <p className="text-app-text text-sm font-semibold">Seguir igual</p>
          <p className="text-app-muted text-xs min-w-0 break-words">
            Con más riesgo de lesión. El plan nunca sube la salida larga más de un 10 %, así que
            {pico != null ? ` tu salida más larga va a llegar a ${km(pico)} km${falta > 0 ? ` (le faltan ${km(falta)} km a los ${km(f.objetivoLargaKm)} km recomendados)` : ''}.` : ' tu salida más larga no va a llegar a la recomendada.'}
          </p>
          <Button size="md" variant="secondary" className="w-full" disabled={busy} onClick={onSeguir}>Seguir igual</Button>
        </div>

        {error && <p className="text-app-coral text-xs">{error}</p>}
        <button type="button" onClick={onEditar} className="text-app-muted text-xs underline self-center py-2">Editar respuestas</button>
      </div>
    </div>
  )
}
