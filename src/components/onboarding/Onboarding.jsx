import { useAuthContext } from '../../context/AuthContext'
import { BASIC_FIELDS } from '../../utils/basicProfile'
import BasicDataWizard from './BasicDataWizard'

// Onboarding de usuarios nuevos: 5 pasos con los datos básicos (nombre, sexo, fecha de nacimiento, peso y
// altura). completeOnboarding guarda esos campos + onboardingDone: true. nivel, diasSemana, objetivo y lesiones
// ya no se piden: sus lectores usan valores por defecto (ver LOGICA_TECNICA.md, sección 3).
export default function Onboarding() {
  const { completeOnboarding } = useAuthContext()
  return (
    <BasicDataWizard
      fields={BASIC_FIELDS}
      finishLabel="Empezar 💪"
      onFinish={(data) => completeOnboarding(data)}
    />
  )
}
