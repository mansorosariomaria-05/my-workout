import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuthContext } from './context/AuthContext'
import { WorkoutDraftProvider } from './context/WorkoutDraftContext'
import { WorkoutsProvider } from './context/WorkoutsContext'
import AuthScreen from './components/auth/AuthScreen'
import Onboarding from './components/onboarding/Onboarding'
import MissingDataScreen from './components/onboarding/MissingDataScreen'
import Layout from './components/layout/Layout'
import Inicio from './pages/Inicio'
import Registro from './pages/Registro'
import Rutinas from './pages/Rutinas'
import Historial from './pages/Historial'
import Progreso from './pages/Progreso'
import ProgresoRunning from './pages/ProgresoRunning'
import ConfigPage from './components/configuracion/ConfigPage'
import PlanCuestionario from './pages/PlanCuestionario'
import MiSemana from './pages/MiSemana'
import SplashScreen from './components/SplashScreen'
import { screenFor } from './utils/profileLoad'
import { missingBasicFields } from './utils/basicProfile'

function LoadingScreen({ message = 'Cargando…', showRetry, onRetry }) {
  return (
    <div className="min-h-screen bg-app-bg flex flex-col items-center justify-center gap-3">
      <div className="w-12 h-12 bg-app-purple rounded-xl flex items-center justify-center">
        <span className="text-2xl">💪</span>
      </div>
      <div className="w-6 h-1 bg-app-purple/40 rounded-full animate-pulse-slow" />
      {message && (
        <p className="text-app-muted text-xs text-center max-w-[220px] mt-2 leading-snug">{message}</p>
      )}
      {showRetry && (
        <button
          onClick={onRetry ?? (() => window.location.reload())}
          className="mt-2 px-4 py-2 rounded-xl text-sm font-medium"
          style={{ backgroundColor: 'rgba(124,92,191,0.2)', color: '#9B7FD4', border: '1px solid rgba(124,92,191,0.3)' }}
        >
          Reintentar
        </button>
      )}
    </div>
  )
}

function AppRoutes() {
  const { user, profile, profileStatus, loading, authTimedOut, retryProfile } = useAuthContext()

  // Qué pantalla corresponde: ver screenFor (utils/profileLoad.js). El onboarding solo aparece con el
  // perfil resuelto; mientras carga o si falla, nunca.
  const screen = screenFor({ user, profile, profileStatus, loading, authTimedOut })
  if (screen === 'session-timeout') return <LoadingScreen message="No pudimos verificar tu sesión. Revisá tu conexión." showRetry />
  if (screen === 'loading') return <LoadingScreen />
  if (screen === 'auth') return <AuthScreen />
  if (screen === 'profile-error') {
    return <LoadingScreen message="No pudimos cargar tu perfil. Revisá tu conexión e intentá de nuevo." showRetry onRetry={retryProfile} />
  }
  if (screen === 'onboarding') return <Onboarding />

  // Perfil listo (onboarding hecho) pero sin algún dato básico: se piden solo los que faltan, una vez.
  // No toca screenFor: la carga del perfil, el timeout y el arranque offline siguen igual.
  const missingFields = missingBasicFields(profile)
  if (missingFields.length > 0) return <MissingDataScreen key={missingFields.join('|')} fields={missingFields} />

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Inicio />} />
        <Route path="registro" element={<Registro />} />
        <Route path="rutinas"  element={<Rutinas />} />
        <Route path="historial" element={<Historial />} />
        <Route path="progreso" element={<Progreso />} />
        <Route path="progreso/running" element={<ProgresoRunning />} />
        <Route path="configuracion" element={<ConfigPage />} />
        {/* Mi semana (plan): sin respuestas lleva al cuestionario */}
        <Route path="plan" element={<MiSemana />} />
      </Route>
      {/* Cuestionario del plan: pantalla completa, sin la barra inferior */}
      <Route path="plan/cuestionario" element={<PlanCuestionario />} />
      {/* /plan/plazo era del plan de carrera (eliminado el 17/12/2026): lleva al cuestionario */}
      <Route path="plan/plazo" element={<Navigate to="/plan/cuestionario" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false)
  const [swReady, setSwReady]       = useState(false)

  useEffect(() => {
    const handler = () => {
      setSwReady(true)
      setTimeout(() => setSwReady(false), 4000)
    }
    window.addEventListener('pwa-offline-ready', handler)
    return () => window.removeEventListener('pwa-offline-ready', handler)
  }, [])

  return (
    <BrowserRouter>
      <AuthProvider>
        <WorkoutsProvider>
        <WorkoutDraftProvider>
          {!splashDone && <SplashScreen onDone={() => setSplashDone(true)} />}
          {splashDone && <AppRoutes />}
          {swReady && (
            <div
              className="fixed bottom-24 inset-x-0 mx-auto w-fit max-w-[calc(100%-2rem)] z-[80] px-4 py-2.5 rounded-xl text-white text-sm font-medium text-center shadow-lg"
              style={{ backgroundColor: '#7C5CBF' }}
            >
              La app está lista para usar sin conexión
            </div>
          )}
        </WorkoutDraftProvider>
        </WorkoutsProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
