import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import { usePlan } from '../hooks/usePlan'
import { useWorkouts } from '../hooks/useWorkouts'
import { generarYGuardar } from '../services/planSync'
import { tienePlanGenerado, necesitaRegenerar } from '../utils/planEngine'
import { getTodayLocal } from '../utils/dates'
import PlanView from '../components/plan/PlanView'

// Ruta /plan: vista de solo lectura del plan generado. Plazo insuficiente → /plan/plazo; sin plan → Inicio.
// Un plan de otra versión del motor se regenera una vez (las semanas pasadas se conservan como están).
export default function PlanPage() {
  const { user } = useAuthContext()
  const { plan, loaded, setPlan } = usePlan(user?.uid)
  const { workouts, loading } = useWorkouts()
  const navigate = useNavigate()
  const regenerado = useRef(false)
  const [fallo, setFallo] = useState(false)
  const pendiente = necesitaRegenerar(plan) && !fallo

  useEffect(() => {
    if (regenerado.current || !loaded || loading || !user?.uid || !pendiente) return
    regenerado.current = true
    generarYGuardar({ uid: user.uid, plan, workouts, today: getTodayLocal() }).then(setPlan).catch(() => setFallo(true))
  }, [loaded, loading, pendiente, plan, workouts, user?.uid, setPlan])

  const cargando = <div className="min-h-[60vh] flex items-center justify-center"><div className="text-app-muted text-sm animate-pulse-slow">Cargando…</div></div>
  if (!plan && !loaded) return cargando
  if (pendiente && !regenerado.current && (!loaded || loading)) return cargando
  if (plan?.estado === 'plazo_insuficiente') return <Navigate to="/plan/plazo" replace />
  if (!tienePlanGenerado(plan)) return pendiente ? cargando : <Navigate to="/" replace />
  return (
    <PlanView plan={plan} today={getTodayLocal()} workouts={workouts} onBack={() => navigate('/')}
      onEditar={() => navigate('/plan/cuestionario', { state: { from: '/plan' } })} />
  )
}
