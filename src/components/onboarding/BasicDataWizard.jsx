import { useState } from 'react'
import Button from '../ui/Button'
import DateInput from '../ui/DateInput'
import { getTodayLocal } from '../../utils/dates'
import { calcAge, validateBasicField, normalizeBasicField, dateYearsAgo, AGE_MAX, AGE_MIN } from '../../utils/basicProfile'

// Asistente de datos básicos, un paso por campo. Lo usan el onboarding (los 5 campos) y la pantalla de datos
// faltantes (solo los que faltan). Valida con utils/basicProfile.js y entrega los valores ya normalizados.

const STEP_TEXT = {
  name:            { title: '¿Cómo te llamás?',                  subtitle: 'Así te saludamos cada día' },
  genero:          { title: 'Sexo',                              subtitle: 'Para personalizar los textos de la app' },
  fechaNacimiento: { title: '¿Cuál es tu fecha de nacimiento?',  subtitle: 'Con esto calculamos tu edad' },
  pesoKg:          { title: '¿Cuánto pesás?',                    subtitle: 'En kilos (podés usar un decimal)' },
  alturaCm:        { title: '¿Cuánto medís?',                    subtitle: 'En centímetros' },
}

const GENERO_OPTIONS = [
  { key: 'femenino',  label: 'Femenino',  emoji: '👩' },
  { key: 'masculino', label: 'Masculino', emoji: '👨' },
]

const INPUT_CLASS = 'w-full bg-app-bg border border-white/10 rounded-xl px-4 py-3.5 text-app-text text-base placeholder-app-muted/40 focus:outline-none focus:border-app-purple/60'


export default function BasicDataWizard({ fields, initial = {}, onFinish, finishLabel, intro }) {
  const today = getTodayLocal()
  const [step, setStep] = useState(0)
  const [values, setValues] = useState(() => Object.fromEntries(fields.map(f => [f, initial[f] ?? ''])))
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  // La fecha se valida a la vista recién cuando la persona eligió una (no por la precarga del selector).
  const [dateTouched, setDateTouched] = useState(!!initial.fechaNacimiento)

  const field   = fields[step]
  const value   = values[field]
  const error   = validateBasicField(field, value, today)
  const isLast  = step === fields.length - 1
  const showErr = error && String(value ?? '').trim() !== '' && field !== 'genero'
    && (field !== 'fechaNacimiento' || dateTouched)

  const set = (v) => setValues(prev => ({ ...prev, [field]: v }))

  const handleNext = async () => {
    if (error || saving) return
    if (!isLast) { setStep(s => s + 1); return }
    setSaving(true)
    setSaveError('')
    try {
      await onFinish(Object.fromEntries(fields.map(f => [f, normalizeBasicField(f, values[f])])))
    } catch {
      setSaveError('No pudimos guardar. Revisá tu conexión e intentá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  const onKeyDown = (e) => { if (e.key === 'Enter') handleNext() }

  const renderField = () => {
    if (field === 'name') return (
      <input autoFocus value={value} onChange={e => set(e.target.value)} onKeyDown={onKeyDown}
        placeholder="Tu nombre" className={INPUT_CLASS} />
    )

    if (field === 'genero') return (
      <div className="space-y-3">
        {GENERO_OPTIONS.map(({ key, label, emoji }) => (
          <button
            key={key}
            onClick={() => set(key)}
            className={`w-full py-3.5 px-4 rounded-xl text-sm text-left border transition-all ${
              value === key
                ? 'bg-app-purple border-app-purple text-white font-medium'
                : 'bg-app-bg border-white/10 text-app-muted hover:border-white/20'
            }`}
          >
            {emoji} {label}
          </button>
        ))}
      </div>
    )

    if (field === 'fechaNacimiento') {
      const age = calcAge(value, today)
      return (
        <div>
          <DateInput value={value} onKeyDown={onKeyDown} ariaLabel="Fecha de nacimiento"
            onChange={(v, { prefill }) => { set(v); if (!prefill) setDateTouched(true) }}
            openAt={dateYearsAgo(today, 30)} min={dateYearsAgo(today, AGE_MAX + 1)} max={dateYearsAgo(today, AGE_MIN)}
            className={`${INPUT_CLASS} h-[3.25rem]`} />
          {dateTouched && !error && age != null && <p className="text-app-purple-light text-sm mt-3">{age} años</p>}
        </div>
      )
    }

    const unit = field === 'pesoKg' ? 'kg' : 'cm'
    return (
      <div className="relative">
        <input autoFocus inputMode={field === 'pesoKg' ? 'decimal' : 'numeric'} value={value}
          onChange={e => set(e.target.value)} onKeyDown={onKeyDown}
          placeholder={field === 'pesoKg' ? '62,5' : '165'} className={`${INPUT_CLASS} pr-14`} />
        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-app-muted text-sm">{unit}</span>
      </div>
    )
  }

  const text = STEP_TEXT[field]

  return (
    <div className="min-h-screen bg-app-bg flex justify-center">
      <div className="w-full max-w-mobile flex flex-col px-6 py-8">
        <div className="flex gap-1.5 mb-8">
          {fields.map((f, i) => (
            <div key={f} className={`h-1 flex-1 rounded-full transition-all ${i <= step ? 'bg-app-purple' : 'bg-app-surface'}`} />
          ))}
        </div>

        <div className="flex-1">
          {intro && <p className="text-app-purple-light text-sm mb-4">{intro}</p>}
          <p className="text-app-muted text-xs mb-1">{step + 1} / {fields.length}</p>
          <h2 className="text-app-text text-xl font-bold mb-1">{text.title}</h2>
          <p className="text-app-muted text-sm mb-8">{text.subtitle}</p>
          {renderField()}
          {showErr && <p className="text-app-coral text-xs mt-2">{error}</p>}
          {saveError && <p className="text-app-coral text-xs mt-4">{saveError}</p>}
        </div>

        <div className="flex gap-3 mt-8">
          {step > 0 && (
            <Button variant="secondary" size="md" onClick={() => setStep(s => s - 1)} className="w-16">
              ←
            </Button>
          )}
          <Button size="lg" onClick={handleNext} disabled={!!error || saving} className="flex-1">
            {saving ? 'Guardando...' : isLast ? finishLabel : 'Continuar'}
          </Button>
        </div>
      </div>
    </div>
  )
}
