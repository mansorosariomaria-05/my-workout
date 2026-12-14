import { describe, it, expect } from 'vitest'
import {
  calcAge, parseNumberInput, validateName, validateGenero, validateFechaNacimiento, validatePesoKg,
  validateAlturaCm, normalizeBasicField, missingBasicFields, dateYearsAgo,
} from './basicProfile.js'

const TODAY = '2026-12-14'

describe('calcAge', () => {
  it('cuenta los años cumplidos', () => {
    expect(calcAge('1990-01-10', TODAY)).toBe(36)
  })
  it('resta uno si este año todavía no cumplió', () => {
    expect(calcAge('1990-12-15', TODAY)).toBe(35)
    expect(calcAge('1990-12-14', TODAY)).toBe(36) // cumple hoy
  })
  it('29 de febrero: cumple el 1 de marzo en años no bisiestos', () => {
    expect(calcAge('2000-02-29', '2027-02-28')).toBe(26)
    expect(calcAge('2000-02-29', '2027-03-01')).toBe(27)
  })
  it('fecha inválida, mal formada o futura → null', () => {
    expect(calcAge('2026-02-30', TODAY)).toBeNull()
    expect(calcAge('14/12/1990', TODAY)).toBeNull()
    expect(calcAge('', TODAY)).toBeNull()
    expect(calcAge(undefined, TODAY)).toBeNull()
    expect(calcAge('2027-01-01', TODAY)).toBeNull()
  })
})

describe('validaciones', () => {
  it('nombre obligatorio (sin contar espacios)', () => {
    expect(validateName('Ro')).toBeNull()
    expect(validateName('   ')).not.toBeNull()
    expect(validateName(undefined)).not.toBeNull()
  })

  it('sexo: solo femenino o masculino; otro cuenta como inválido', () => {
    expect(validateGenero('femenino')).toBeNull()
    expect(validateGenero('masculino')).toBeNull()
    expect(validateGenero('otro')).not.toBeNull()
    expect(validateGenero('')).not.toBeNull()
  })

  it('fecha de nacimiento: edad entre 13 y 100 años, ambos incluidos', () => {
    expect(validateFechaNacimiento('2013-12-14', TODAY)).toBeNull()       // 13 justos
    expect(validateFechaNacimiento('2013-12-15', TODAY)).not.toBeNull()   // 12
    expect(validateFechaNacimiento('1926-12-14', TODAY)).toBeNull()       // 100 justos
    expect(validateFechaNacimiento('1925-12-14', TODAY)).not.toBeNull()   // 101
    expect(validateFechaNacimiento('', TODAY)).not.toBeNull()
    expect(validateFechaNacimiento('2030-01-01', TODAY)).not.toBeNull()
  })

  it('peso: 30–250 kg, hasta 1 decimal, acepta coma', () => {
    expect(validatePesoKg('62,5')).toBeNull()
    expect(validatePesoKg('62.5')).toBeNull()
    expect(validatePesoKg(62.5)).toBeNull()
    expect(validatePesoKg('30')).toBeNull()
    expect(validatePesoKg('250')).toBeNull()
    expect(validatePesoKg('29.9')).not.toBeNull()
    expect(validatePesoKg('250.1')).not.toBeNull()
    expect(validatePesoKg('62.55')).not.toBeNull()
    expect(validatePesoKg('abc')).not.toBeNull()
    expect(validatePesoKg('')).not.toBeNull()
  })

  it('altura: entero entre 120 y 230 cm', () => {
    expect(validateAlturaCm('165')).toBeNull()
    expect(validateAlturaCm(120)).toBeNull()
    expect(validateAlturaCm('230')).toBeNull()
    expect(validateAlturaCm('119')).not.toBeNull()
    expect(validateAlturaCm('231')).not.toBeNull()
    expect(validateAlturaCm('165.5')).not.toBeNull()
    expect(validateAlturaCm('')).not.toBeNull()
  })
})

describe('parseNumberInput / normalizeBasicField', () => {
  it('convierte coma o punto y rechaza texto', () => {
    expect(parseNumberInput('62,5')).toBe(62.5)
    expect(parseNumberInput(' 70 ')).toBe(70)
    expect(parseNumberInput('-5')).toBeNull()
    expect(parseNumberInput('1e3')).toBeNull()
  })
  it('deja los valores listos para guardar', () => {
    expect(normalizeBasicField('name', '  Ro  ')).toBe('Ro')
    expect(normalizeBasicField('pesoKg', '62,5')).toBe(62.5)
    expect(normalizeBasicField('alturaCm', '165')).toBe(165)
    expect(normalizeBasicField('genero', 'femenino')).toBe('femenino')
  })
})

describe('dateYearsAgo', () => {
  it('resta años manteniendo día y mes; el 29/2 pasa al 28/2 en años no bisiestos', () => {
    expect(dateYearsAgo('2026-12-14', 30)).toBe('1996-12-14')
    expect(dateYearsAgo('2028-02-29', 30)).toBe('1998-02-28')
    expect(dateYearsAgo('2028-02-29', 4)).toBe('2024-02-29')
  })
})

describe('missingBasicFields', () => {
  const complete = { name: 'Ro', genero: 'femenino', fechaNacimiento: '1990-05-01', pesoKg: 60, alturaCm: 165 }

  it('perfil completo → nada falta', () => {
    expect(missingBasicFields(complete, TODAY)).toEqual([])
  })
  it('perfil viejo (sin los campos nuevos) → faltan fecha, peso y altura', () => {
    expect(missingBasicFields({ name: 'Ro', genero: 'femenino', nivel: 'intermedio' }, TODAY))
      .toEqual(['fechaNacimiento', 'pesoKg', 'alturaCm'])
  })
  it("genero 'otro' cuenta como faltante", () => {
    expect(missingBasicFields({ ...complete, genero: 'otro' }, TODAY)).toEqual(['genero'])
  })
  it('valores guardados fuera de rango cuentan como faltantes; sin perfil faltan todos', () => {
    expect(missingBasicFields({ ...complete, pesoKg: 10 }, TODAY)).toEqual(['pesoKg'])
    expect(missingBasicFields(null, TODAY)).toEqual(['name', 'genero', 'fechaNacimiento', 'pesoKg', 'alturaCm'])
  })
})
