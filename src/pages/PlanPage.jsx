import { Navigate, useNavigate } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import { usePlan } from '../hooks/usePlan'
import { tienePlanGenerado } from '../utils/planEngine'
import { getTodayLocal } from '../utils/dates'
import PlanView from '../components/plan/PlanView'

// Ruta /plan: vista de solo lectura del plan generado. Plazo insuficiente → /plan/plazo; sin plan → Inicio.
export default function PlanPage() {
  const { user } = useAuthContext()
  const { plan, loaded } = usePlan(user?.uid)
  const navigate = useNavigate()
  if (!plan && !loaded) return <div className="min-h-[60vh] flex items-center justify-center"><div className="text-app-muted text-sm animate-pulse-slow">Cargando…</div></div>
  if (plan?.estado === 'plazo_insuficiente') return <Navigate to="/plan/plazo" replace />
  if (!tienePlanGenerado(plan)) return <Navigate to="/" replace />
  return (
    <PlanView plan={plan} today={getTodayLocal()} onBack={() => navigate('/')}
      onEditar={() => navigate('/plan/cuestionario', { state: { from: '/plan' } })} />
  )
}
