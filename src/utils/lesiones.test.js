import { describe, it, expect } from 'vitest'
import { lesionesYesFor, getLesionNotice } from './lesiones.js'

describe('lesionesYesFor', () => {
  it('texto real → true; vacío o "Ninguna" → false', () => {
    expect(lesionesYesFor('Rodilla derecha')).toBe(true)
    expect(lesionesYesFor('')).toBe(false)
    expect(lesionesYesFor('   ')).toBe(false)
    expect(lesionesYesFor(' ninguna ')).toBe(false)
    expect(lesionesYesFor(undefined)).toBe(false)
  })
})

describe('getLesionNotice', () => {
  it('usuario nuevo que carga la lesión en Configuración (se guardan texto + lesionesYes) → aviso', () => {
    const text = 'Hombro izquierdo'
    expect(getLesionNotice({ lesiones: text, lesionesYes: lesionesYesFor(text) })).toBe('Hombro izquierdo')
  })
  it('perfil sin lesionesYes pero con texto → aviso', () => {
    expect(getLesionNotice({ lesiones: 'Lumbar' })).toBe('Lumbar')
  })
  it('onboarding viejo con "Sí" → aviso; con "No" (Ninguna, false) → nada', () => {
    expect(getLesionNotice({ lesiones: 'Rodilla', lesionesYes: true })).toBe('Rodilla')
    expect(getLesionNotice({ lesiones: 'Ninguna', lesionesYes: false })).toBeNull()
  })
  it('sin datos, texto vacío o lesionesYes true sin texto → nada', () => {
    expect(getLesionNotice(undefined)).toBeNull()
    expect(getLesionNotice({})).toBeNull()
    expect(getLesionNotice({ lesiones: '', lesionesYes: true })).toBeNull()
  })
})
