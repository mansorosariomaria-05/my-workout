import { useState } from 'react'
import Button from '../ui/Button'
import DateInput from '../ui/DateInput'
import { addDays } from '../../utils/weeks'
import { DISTANCIAS_OTRA, validarOtraCarrera, nuevoIdCarrera } from '../../utils/planAnswers'

const INPUT = 'w-full bg-app-bg border border-white/10 rounded-xl px-4 py-3 text-app-text text-base placeholder-app-muted/40 focus:outline-none focus:border-app-purple/60'

// Formulario chico para agregar una carrera intermedia (cuestionario y /plan): fecha, distancia (5K, 10K, 21K u
// otra entre 3 y 42 km) y nombre opcional. Valida con validarOtraCarrera; onGuardar(carrera) recibe
// { id, fecha, distanciaKm, nombre } y puede devolver una promesa (busy mientras tanto).
export default function OtraCarreraForm({ respuestas, today, otras = [], onGuardar, onCancelar, busy = false, error: errorExterno = '' }) {
  const [fecha, setFecha] = useState('')
  const [opcion, setOpcion] = useState(null) // '5K' | '10K' | '21K' | 'otra'
  const [otraKm, setOtraKm] = useState('')
  const [nombre, setNombre] = useState('')
  const [intento, setIntento] = useState(false)

  const distanciaKm = opcion === 'otra' ? otraKm : DISTANCIAS_OTRA.find(d => d.key === opcion)?.km ?? null
  const carrera = { id: null, fecha, distanciaKm, nombre: nombre.trim() || null }
  const error = !opcion ? 'Elegí la distancia.' : validarOtraCarrera(carrera, respuestas, today, otras)
  const maxFecha = respuestas?.fechaObjetivo ? addDays(respuestas.fechaObjetivo, -21) : undefined

  const guardar = () => {
    setIntento(true)
    if (error || busy) return
    onGuardar?.({ ...carrera, id: nuevoIdCarrera(), distanciaKm: Number(String(distanciaKm).replace(',', '.')) })
  }

  return (
    <div className="bg-app-surface rounded-xl p-3 space-y-3 border border-white/10 min-w-0" role="group" aria-label="Agregar carrera">
      <div>
        <p className="text-app-muted text-xs mb-1.5">Fecha</p>
        <DateInput value={fecha} ariaLabel="Fecha de la carrera" onChange={(v, { prefill }) => { if (!prefill) setFecha(v) }}
          min={addDays(today, 1)} max={maxFecha} placeholder="Elegí la fecha" className={`${INPUT} h-[3rem]`} />
      </div>
      <div>
        <p className="text-app-muted text-xs mb-1.5">Distancia</p>
        <div className="grid grid-cols-4 gap-1.5">
          {[...DISTANCIAS_OTRA.map(d => d.key), 'otra'].map(k => (
            <button key={k} type="button" aria-pressed={opcion === k} onClick={() => setOpcion(k)}
              className={`py-2.5 px-1 rounded-xl text-sm border min-w-0 ${opcion === k ? 'bg-app-purple border-app-purple text-white font-medium' : 'bg-app-bg border-white/10 text-app-muted'}`}>
              {k === 'otra' ? 'Otra' : k}
            </button>
          ))}
        </div>
        {opcion === 'otra' && (
          <input inputMode="decimal" value={otraKm} onChange={e => setOtraKm(e.target.value)} placeholder="Km (de 3 a 42)" aria-label="Distancia en km" className={`${INPUT} mt-2 text-sm`} />
        )}
      </div>
      <input value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Nombre (opcional)" aria-label="Nombre de la carrera" maxLength={60} className={`${INPUT} text-sm`} />
      {intento && error && <p className="text-app-coral text-xs">{error}</p>}
      {errorExterno && <p className="text-app-coral text-xs">{errorExterno}</p>}
      <div className="flex gap-2">
        {onCancelar && <Button variant="secondary" size="md" className="flex-1" onClick={onCancelar} disabled={busy}>Cancelar</Button>}
        <Button size="md" className="flex-1" onClick={guardar} disabled={busy}>{busy ? 'Guardando...' : 'Guardar carrera'}</Button>
      </div>
    </div>
  )
}
