import { useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import { useWorkouts } from '../hooks/useWorkouts'
import { usePlan } from '../hooks/usePlan'
import { guardarRespuestasYGenerar } from '../services/planSync'
import { generarPlan } from '../utils/planEngine'
import { getTodayLocal } from '../utils/dates'
import PlazoView from '../components/plan/PlazoView'

// Ruta /plan/plazo (sin barra inferior): el plazo no alcanza. Cada opción actualiza las respuestas y regenera:
// la fecha sugerida, la distancia intermedia (meta "terminarla") o seguir igual (aceptaRiesgo: true).
export default function PlanPlazo() {
  const { user } = useAuthContext()
  const { workouts } = useWorkouts()
  const { plan, loaded } = usePlan(user?.uid)
  const navigate = useNavigate()
  const today = getTodayLocal()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const preview = useMemo(() => (plan?.respuestas
    ? generarPlan({ respuestas: { ...plan.respuestas, aceptaRiesgo: true }, workouts, today, previo: plan })
    : null), [plan, workouts, today])

  if (!plan && !loaded) return <div className="min-h-screen bg-app-bg flex items-center justify-center"><div className="text-app-muted text-sm animate-pulse-slow">Cargando…</div></div>
  if (plan?.estado !== 'plazo_insuficiente' || !plan.factibilidad) return <Navigate to="/plan" replace />

  const aplicar = async (cambios) => {
    setBusy(true)
    setError('')
    try {
      await guardarRespuestasYGenerar({ uid: user.uid, respuestas: { ...plan.respuestas, ...cambios }, workouts, today, previo: plan })
      navigate('/plan', { replace: true })
    } catch {
      setError('No pudimos guardar. Revisá tu conexión e intentá de nuevo.')
      setBusy(false)
    }
  }
  const op = plan.factibilidad.opciones ?? {}

  return (
    <PlazoView
      factibilidad={plan.factibilidad}
      preview={preview}
      busy={busy}
      error={error}
      onFecha={() => aplicar({ fechaObjetivo: op.fechaSugerida, aceptaRiesgo: false })}
      onDistancia={() => aplicar({ carrera: { ...plan.respuestas.carrera, distancia: op.distanciaIntermedia, meta: 'terminar', tiempoObjetivo: null }, aceptaRiesgo: false })}
      onSeguir={() => aplicar({ aceptaRiesgo: true })}
      onEditar={() => navigate('/plan/cuestionario', { state: { from: '/plan' } })}
    />
  )
}
