import { describe, it, expect } from 'vitest'
import { getReturnReductionPct } from './returnRoutine.js'
import { getWeeklyGoal } from './progressStats.js'
import { textoGenero } from './genero.js'

// Usuarios del onboarding de 5 pasos: el perfil solo tiene los datos básicos. nivel, diasSemana, objetivo y
// lesiones no existen y cada lector tiene que usar su valor por defecto sin errores.
const NEW_PROFILE = { name: 'Ro', genero: 'femenino', fechaNacimiento: '1990-05-01', pesoKg: 60, alturaCm: 165, onboardingDone: true }

describe('perfil nuevo sin nivel, diasSemana, objetivo ni lesiones', () => {
  it('baja de pesos después de un parate: no suma el +5 % de principiante', () => {
    expect(getReturnReductionPct({ days: 20, lastStrengthDate: '2026-11-20', profile: NEW_PROFILE })).toBe(10)
    expect(getReturnReductionPct({ days: 20, lastStrengthDate: '2026-11-20', profile: { ...NEW_PROFILE, nivel: 'principiante' } })).toBe(15)
  })

  it('objetivo semanal (anillo de Inicio y Progreso): 3 días', () => {
    expect(getWeeklyGoal(NEW_PROFILE)).toBe(3)
  })

})

describe('textoGenero', () => {
  it('femenino y masculino eligen su texto', () => {
    expect(textoGenero('femenino', 'campeón', 'campeona', 'campeón/a')).toBe('campeona')
    expect(textoGenero('masculino', 'campeón', 'campeona', 'campeón/a')).toBe('campeón')
  })
  it("'otro' (perfil viejo) o sin dato usan el texto neutro", () => {
    expect(textoGenero('otro', 'campeón', 'campeona', 'campeón/a')).toBe('campeón/a')
    expect(textoGenero(undefined, 'campeón', 'campeona', 'campeón/a')).toBe('campeón/a')
  })
})
