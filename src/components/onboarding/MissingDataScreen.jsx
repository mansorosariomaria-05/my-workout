import { useAuthContext } from '../../context/AuthContext'
import BasicDataWizard from './BasicDataWizard'

// Usuarios que ya hicieron el onboarding pero les falta algún dato básico (perfiles anteriores al onboarding de
// 5 pasos, o genero 'otro'). Pregunta solo esos campos y guarda con updateProfile; con el perfil completo,
// missingBasicFields queda vacío y la pantalla no vuelve a aparecer.
export default function MissingDataScreen({ fields }) {
  const { profile, updateProfile } = useAuthContext()
  const initial = fields.includes('name') ? { name: profile?.name ?? '' } : {}
  return (
    <BasicDataWizard
      fields={fields}
      initial={initial}
      intro="Nos faltan algunos datos para completar tu perfil."
      finishLabel="Guardar"
      onFinish={(data) => updateProfile(data)}
    />
  )
}
