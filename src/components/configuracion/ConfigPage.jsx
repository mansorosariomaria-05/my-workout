import { useState, useMemo } from 'react'
import { getFatigueStatus } from '../../utils/progressStats'
import { formatScore, formatNumber } from '../../utils/format'
import { lesionesYesFor } from '../../utils/lesiones'
import { calcAge, validateBasicField, normalizeBasicField, dateYearsAgo, BASIC_FIELDS, GENERO_VALUES, AGE_MAX, AGE_MIN } from '../../utils/basicProfile'
import { useNavigate } from 'react-router-dom'
import { useAuthContext } from '../../context/AuthContext'
import { useWorkouts } from '../../hooks/useWorkouts'
import { useWorkoutDraft } from '../../context/WorkoutDraftContext'
import { logout } from '../../services/auth'
import { saveWorkout } from '../../services/db'
import Button from '../ui/Button'
import Card from '../ui/Card'
import DateInput from '../ui/DateInput'
import { getTodayLocal } from '../../utils/dates'

const OBJETIVO_OPTIONS = ['Tonificar', 'Ganar masa muscular', 'Ganar fuerza', 'Mejorar resistencia', 'Bienestar general']
const NIVEL_OPTIONS    = ['Principiante (<1 año)', 'Intermedio (1-3 años)', 'Avanzado (>3 años)']

const GENERO_LABEL = { femenino: 'Femenino', masculino: 'Masculino' }
const FIELD_CLASS  = 'w-full bg-app-bg border border-white/10 rounded-xl px-3 py-2 text-app-text text-sm focus:outline-none'

// Campos de "Mi perfil" que se siguen editando (en uso hasta que exista el plan semanal). objectives,
// tiposPreferidos, sesionesFuerzaObjetivo, tipoRutina y equipamiento ya no se editan ni se escriben.
const PROFILE_FIELDS = ['objetivo', 'nivel', 'diasSemana', 'lesiones']
const pickProfileFields = (p) => Object.fromEntries(PROFILE_FIELDS.map(k => [k, p?.[k]]))

// 'YYYY-MM-DD' → 'dd/mm/aaaa'
const formatBirthDate = (str) => str.split('-').reverse().join('/')

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-app-muted text-sm shrink-0">{label}</span>
      <span className="text-app-text text-sm text-right min-w-0 break-words">{value}</span>
    </div>
  )
}

function FieldError({ msg }) {
  return msg ? <p className="text-app-coral text-xs mt-1">{msg}</p> : null
}

function Section({ title, children }) {
  return (
    <div>
      <p className="text-app-muted text-xs font-medium uppercase tracking-wider px-1 mb-2">{title}</p>
      <Card>{children}</Card>
    </div>
  )
}

function Toggle({ label, value, onChange }) {
  return (
    <label className="flex items-center justify-between py-1 cursor-pointer">
      <span className="text-app-text text-sm text-right min-w-0 break-words">{label}</span>
      <div
        onClick={() => onChange(!value)}
        className={`w-10 h-6 rounded-full transition-all relative flex-shrink-0 ${value ? 'bg-app-purple' : 'bg-app-bg border border-white/10'}`}
      >
        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${value ? 'left-5' : 'left-1'}`} />
      </div>
    </label>
  )
}

export default function ConfigPage() {
  const { user, profile, settings, updateProfile, updateSettings } = useAuthContext()
  const { workouts, forceReload } = useWorkouts()
  const { clearDraft: clearWorkoutInProgress } = useWorkoutDraft()
  const navigate = useNavigate()

  const [editingProfile, setEditingProfile] = useState(false)
  const [draft, setDraft] = useState(() => pickProfileFields(profile))
  const [editingData, setEditingData] = useState(false)
  const [dataDraft, setDataDraft] = useState({})
  // Campos que la persona ya tocó: los errores se muestran solo en esos (nunca al abrir el editor).
  const [dataTouched, setDataTouched] = useState({})
  const editData = (field, v, touch = true) => {
    setDataDraft(d => ({ ...d, [field]: v }))
    if (touch) setDataTouched(t => ({ ...t, [field]: true }))
  }
  const [saving, setSaving]     = useState(false)
  const [importing, setImporting] = useState(false)
  const [msg, setMsg] = useState('')

  const showMsg = (text) => { setMsg(text); setTimeout(() => setMsg(''), 2000) }

  // Solo se escriben los campos que cambiaron: un campo que el usuario nunca tuvo (usuarios nuevos sin nivel,
  // días, objetivo ni lesiones) sigue sin existir y sus lectores usan el valor por defecto.
  const saveProfile = async () => {
    const changes = Object.fromEntries(PROFILE_FIELDS
      .filter(k => draft[k] !== undefined && draft[k] !== (profile?.[k] ?? undefined))
      .map(k => [k, draft[k]]))
    // El aviso de lesión en cada ejercicio depende de lesionesYes: se escribe junto con el texto.
    if ('lesiones' in changes) changes.lesionesYes = lesionesYesFor(changes.lesiones)
    setSaving(true)
    try {
      if (Object.keys(changes).length) await updateProfile(changes)
      setEditingProfile(false)
      showMsg('Perfil actualizado')
    } catch {
      showMsg('No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  // ─── Mis datos ──────────────────────────────────────────────────────────────
  const age = calcAge(profile?.fechaNacimiento)
  const draftAge = calcAge(dataDraft.fechaNacimiento)
  const dataErrors = editingData
    ? Object.fromEntries(BASIC_FIELDS.map(f => [f, validateBasicField(f, dataDraft[f])]))
    : {}
  const hasDataErrors = Object.values(dataErrors).some(Boolean)

  const startEditData = () => {
    setDataDraft({
      name: profile?.name ?? '',
      genero: GENERO_VALUES.includes(profile?.genero) ? profile.genero : '',
      fechaNacimiento: profile?.fechaNacimiento ?? '',
      pesoKg: profile?.pesoKg != null ? String(profile.pesoKg).replace('.', ',') : '',
      alturaCm: profile?.alturaCm != null ? String(profile.alturaCm) : '',
    })
    setDataTouched({})
    setEditingData(true)
  }

  const saveData = async () => {
    if (hasDataErrors) return
    setSaving(true)
    try {
      await updateProfile(Object.fromEntries(BASIC_FIELDS.map(f => [f, normalizeBasicField(f, dataDraft[f])])))
      setEditingData(false)
      showMsg('Datos actualizados')
    } catch {
      showMsg('No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = async () => {
    clearWorkoutInProgress()
    await logout()
    navigate('/', { replace: true })
  }

  const exportData = async () => {
    const data = { profile, settings, workouts }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `myworkout-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const importData = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      try {
        const data = JSON.parse(ev.target.result)
        setImporting(true)
        if (data.profile)  await updateProfile(data.profile)
        if (data.settings) await updateSettings(data.settings)
        if (Array.isArray(data.workouts)) {
          for (const w of data.workouts) {
            const { id, createdAt, ...workoutData } = w
            await saveWorkout(user.uid, workoutData, workoutData.date ?? null)
          }
        }
        if (Array.isArray(data.workouts)) await forceReload()
        showMsg('Datos importados correctamente')
      } catch {
        showMsg('Error al importar')
      } finally {
        setImporting(false)
        e.target.value = ''
      }
    }
    reader.readAsText(file)
  }

  // Fuente única del estado de cansancio (utils/progressStats.js): promedio de las últimas 2 semanas completas
  // ≥ 7, con al menos 3 registros.
  const fatigueStatus = useMemo(() => getFatigueStatus(workouts), [workouts])
  const avgFatigue = fatigueStatus.avg ?? 0
  const suggestDeload = fatigueStatus.high

  return (
    <div className="min-h-screen bg-app-bg">
      <div className="px-4 pt-5 pb-2 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-app-muted">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-app-text text-xl font-bold">Configuración</h1>
      </div>

      {msg && (
        <div className="mx-4 mb-3 bg-app-green/20 border border-app-green-light/30 rounded-xl px-4 py-2.5 text-app-green-light text-sm text-center">
          {msg}
        </div>
      )}

      <div className="px-4 space-y-5 pb-8">
        <Section title="Mis datos">
          {!editingData ? (
            <div className="space-y-3">
              <Row label="Nombre" value={profile?.name || '—'} />
              <Row label="Sexo" value={GENERO_LABEL[profile?.genero] ?? '—'} />
              <Row label="Fecha de nacimiento" value={profile?.fechaNacimiento
                ? `${formatBirthDate(profile.fechaNacimiento)}${age != null ? ` · ${age} años` : ''}` : '—'} />
              <Row label="Peso" value={profile?.pesoKg != null ? `${formatNumber(profile.pesoKg)} kg` : '—'} />
              <Row label="Altura" value={profile?.alturaCm != null ? `${formatNumber(profile.alturaCm)} cm` : '—'} />
              <Button size="sm" variant="secondary" onClick={startEditData}>Editar datos</Button>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="text-app-muted text-xs mb-1 block">Nombre</label>
                <input value={dataDraft.name} onChange={e => editData('name', e.target.value)}
                  className={FIELD_CLASS} />
                <FieldError msg={dataTouched.name && dataErrors.name} />
              </div>
              <div>
                <label className="text-app-muted text-xs mb-1 block">Sexo</label>
                <div className="flex gap-2">
                  {GENERO_VALUES.map(val => (
                    <button key={val} onClick={() => editData('genero', val)}
                      className={`flex-1 py-2 rounded-xl text-xs border transition-all ${dataDraft.genero === val ? 'border-app-purple bg-app-purple/20 text-app-purple-light' : 'border-white/10 text-app-muted'}`}>
                      {GENERO_LABEL[val]}
                    </button>
                  ))}
                </div>
                <FieldError msg={dataTouched.genero && dataErrors.genero} />
              </div>
              <div>
                <label className="text-app-muted text-xs mb-1 block">
                  Fecha de nacimiento{(dataTouched.fechaNacimiento || profile?.fechaNacimiento) && draftAge != null && !dataErrors.fechaNacimiento ? ` · ${draftAge} años` : ''}
                </label>
                <DateInput value={dataDraft.fechaNacimiento} ariaLabel="Fecha de nacimiento"
                  onChange={(v, { prefill }) => editData('fechaNacimiento', v, !prefill)}
                  openAt={dateYearsAgo(getTodayLocal(), 30)} min={dateYearsAgo(getTodayLocal(), AGE_MAX + 1)} max={dateYearsAgo(getTodayLocal(), AGE_MIN)}
                  className={`${FIELD_CLASS} h-9`} />
                <FieldError msg={dataTouched.fechaNacimiento && dataErrors.fechaNacimiento} />
              </div>
              <div className="flex gap-3">
                <div className="flex-1 min-w-0">
                  <label className="text-app-muted text-xs mb-1 block">Peso (kg)</label>
                  <input inputMode="decimal" value={dataDraft.pesoKg}
                    onChange={e => editData('pesoKg', e.target.value)} className={FIELD_CLASS} />
                  <FieldError msg={dataTouched.pesoKg && dataErrors.pesoKg} />
                </div>
                <div className="flex-1 min-w-0">
                  <label className="text-app-muted text-xs mb-1 block">Altura (cm)</label>
                  <input inputMode="numeric" value={dataDraft.alturaCm}
                    onChange={e => editData('alturaCm', e.target.value)} className={FIELD_CLASS} />
                  <FieldError msg={dataTouched.alturaCm && dataErrors.alturaCm} />
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={saveData} disabled={saving || hasDataErrors} className="flex-1">
                  {saving ? 'Guardando...' : 'Guardar'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditingData(false)}>Cancelar</Button>
              </div>
            </div>
          )}
        </Section>

        <Section title="Mi perfil">
          {!editingProfile ? (
            <div className="space-y-3">
              <Row label="Objetivo" value={profile?.objetivo || '—'} />
              <Row label="Nivel" value={profile?.nivel || '—'} />
              <Row label="Días / semana" value={profile?.diasSemana ?? '—'} />
              {profile?.lesiones && profile.lesiones !== 'Ninguna' && (
                <div className="flex justify-between gap-4">
                  <span className="text-app-muted text-sm shrink-0">Lesiones</span>
                  <span className="text-app-coral text-sm text-right min-w-0 max-w-[180px] break-words">{profile.lesiones}</span>
                </div>
              )}
              <Button size="sm" variant="secondary" onClick={() => { setDraft(pickProfileFields(profile)); setEditingProfile(true) }}>
                Editar perfil
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="text-app-muted text-xs mb-1 block">Objetivo</label>
                <select value={draft.objetivo ?? ''} onChange={e => setDraft(d => ({ ...d, objetivo: e.target.value }))}
                  className="w-full bg-app-bg border border-white/10 rounded-xl px-3 py-2 text-app-text text-sm focus:outline-none">
                  {!draft.objetivo && <option value="">—</option>}
                  {OBJETIVO_OPTIONS.map(o => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="text-app-muted text-xs mb-1 block">Nivel</label>
                <select value={draft.nivel ?? ''} onChange={e => setDraft(d => ({ ...d, nivel: e.target.value }))}
                  className="w-full bg-app-bg border border-white/10 rounded-xl px-3 py-2 text-app-text text-sm focus:outline-none">
                  {!draft.nivel && <option value="">—</option>}
                  {draft.nivel && !NIVEL_OPTIONS.includes(draft.nivel) && <option>{draft.nivel}</option>}
                  {NIVEL_OPTIONS.map(o => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="text-app-muted text-xs mb-1 block">Días disponibles</label>
                <div className="flex gap-2">
                  {[2,3,4,5,6].map(d => (
                    <button key={d} onClick={() => setDraft(p => ({ ...p, diasSemana: d }))}
                      className={`flex-1 py-2 rounded-xl text-sm border ${draft.diasSemana === d ? 'border-app-purple bg-app-purple/20 text-app-purple-light' : 'border-white/10 text-app-muted'}`}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-app-muted text-xs mb-1 block">Lesiones / limitaciones</label>
                <textarea value={draft.lesiones ?? ''} onChange={e => setDraft(d => ({ ...d, lesiones: e.target.value }))}
                  rows={2} className="w-full bg-app-bg border border-white/10 rounded-xl px-3 py-2 text-app-text text-sm focus:outline-none resize-none" />
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={saveProfile} disabled={saving} className="flex-1">
                  {saving ? 'Guardando...' : 'Guardar'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditingProfile(false)}>Cancelar</Button>
              </div>
            </div>
          )}
        </Section>

        <Section title="Semana de descarga">
          {suggestDeload && !settings?.deloadActive && (
            <div className="bg-app-amber/10 border border-app-amber/30 rounded-xl px-3 py-2.5 mb-3">
              <p className="text-app-amber text-xs font-medium">Tu cansancio promedio de las últimas 2 semanas es {formatScore(avgFatigue)}/10</p>
              <p className="text-app-muted text-xs mt-0.5">Se recomienda activar una semana de descarga</p>
            </div>
          )}
          <Toggle
            label="Semana de descarga"
            value={settings?.deloadActive ?? false}
            onChange={(v) => updateSettings({ deloadActive: v })}
          />
          {settings?.deloadActive && (
            <div className="mt-3 pt-3 border-t border-white/5 space-y-1">
              <p className="text-app-muted text-xs">· Fuerza: 65% del peso habitual, 2 series</p>
              <p className="text-app-muted text-xs">· Cardio: 20-40 min, ritmo suave</p>
              <p className="text-app-muted text-xs">· HIIT: aviso antes de empezar</p>
            </div>
          )}
        </Section>

        <Section title="Timer de descanso">
          <div>
            <p className="text-app-muted text-xs mb-2">Segundos de descanso por defecto</p>
            <input
              type="number"
              value={settings?.restTimerSeconds ?? 90}
              onChange={e => updateSettings({ restTimerSeconds: Number(e.target.value) })}
              className="w-full bg-app-bg border border-white/10 rounded-xl px-3 py-2 text-app-text text-sm text-center focus:outline-none"
            />
          </div>
        </Section>

        <Section title="Datos">
          <div className="space-y-3">
            <Button size="md" variant="secondary" onClick={exportData} className="w-full">
              Exportar datos (JSON)
            </Button>
            <label className={`block ${importing ? 'pointer-events-none opacity-60' : ''}`}>
              <div className="w-full py-2.5 px-4 rounded-xl bg-app-elevated text-app-muted text-sm text-center border border-white/10 cursor-pointer active:scale-95">
                {importing ? 'Importando...' : 'Importar datos (JSON)'}
              </div>
              <input type="file" accept=".json" className="hidden" onChange={importData} disabled={importing} />
            </label>
          </div>
        </Section>

        <Button size="lg" variant="danger" onClick={handleLogout}>
          Cerrar sesión
        </Button>
      </div>
    </div>
  )
}
