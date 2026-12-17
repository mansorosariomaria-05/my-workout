import { describe, it, expect } from 'vitest'
import { lesionesYesFor } from './lesiones.js'

describe('lesionesYesFor', () => {
  it('texto real → true; vacío o "Ninguna" → false', () => {
    expect(lesionesYesFor('Rodilla derecha')).toBe(true)
    expect(lesionesYesFor('')).toBe(false)
    expect(lesionesYesFor('   ')).toBe(false)
    expect(lesionesYesFor(' ninguna ')).toBe(false)
    expect(lesionesYesFor(undefined)).toBe(false)
  })
})
