// Datos básicos del perfil (onboarding, pantalla de datos faltantes y "Mis datos" de Configuración):
// name, genero, fechaNacimiento, pesoKg y alturaCm. Funciones PURAS: edad, validación por campo y qué falta.
import { getTodayLocal } from './dates.js'

export const BASIC_FIELDS = ['name', 'genero', 'fechaNacimiento', 'pesoKg', 'alturaCm']

export const GENERO_VALUES = ['femenino', 'masculino']

export const AGE_MIN = 13
export const AGE_MAX = 100
export const PESO_MIN = 30
export const PESO_MAX = 250
export const ALTURA_MIN = 120
export const ALTURA_MAX = 230

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

// 'YYYY-MM-DD' → { y, m, d } si es una fecha real del calendario; si no, null.
function parseDateParts(str) {
  const match = DATE_RE.exec(String(str ?? ''))
  if (!match) return null
  const [y, m, d] = match.slice(1).map(Number)
  const dt = new Date(y, m - 1, d)
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null
  return { y, m, d }
}

// Edad en años cumplidos a la fecha `today` ('YYYY-MM-DD', local). Resta uno si este año todavía no cumplió.
// Fecha inválida o posterior a hoy → null.
export function calcAge(fechaNacimiento, today = getTodayLocal()) {
  const birth = parseDateParts(fechaNacimiento)
  const now = parseDateParts(today)
  if (!birth || !now) return null
  let age = now.y - birth.y
  if (now.m < birth.m || (now.m === birth.m && now.d < birth.d)) age -= 1
  return age >= 0 ? age : null
}

// 'YYYY-MM-DD' de hace `years` años desde `today` (límites y fecha inicial del selector). Un 29/2 pasa al 28/2
// si ese año no es bisiesto.
export function dateYearsAgo(today, years) {
  const y = Number(today.slice(0, 4)) - years
  let md = today.slice(4)
  if (md === '-02-29' && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) md = '-02-28'
  return `${y}${md}`
}

// Texto de un número tal como lo escribe el usuario ("62,5" o "62.5") → número, o null si no es un número.
export function parseNumberInput(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  const s = String(value ?? '').trim().replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(s)) return null
  return Number(s)
}

const decimals = (n) => {
  const s = String(n)
  return s.includes('.') ? s.split('.')[1].length : 0
}

// Cada validador devuelve null si el valor es válido, o el mensaje de error para mostrar.
export function validateName(value) {
  return String(value ?? '').trim().length > 0 ? null : 'Escribí tu nombre'
}

export function validateGenero(value) {
  return GENERO_VALUES.includes(value) ? null : 'Elegí una opción'
}

export function validateFechaNacimiento(value, today = getTodayLocal()) {
  if (!value) return 'Elegí tu fecha de nacimiento'
  const age = calcAge(value, today)
  if (age == null) return 'Fecha inválida'
  if (age < AGE_MIN || age > AGE_MAX) return `La edad tiene que estar entre ${AGE_MIN} y ${AGE_MAX} años`
  return null
}

export function validatePesoKg(value) {
  const n = parseNumberInput(value)
  if (n == null) return 'Escribí tu peso en kg'
  if (decimals(String(value).trim().replace(',', '.')) > 1) return 'Usá como máximo 1 decimal'
  if (n < PESO_MIN || n > PESO_MAX) return `El peso tiene que estar entre ${PESO_MIN} y ${PESO_MAX} kg`
  return null
}

export function validateAlturaCm(value) {
  const n = parseNumberInput(value)
  if (n == null) return 'Escribí tu altura en cm'
  if (!Number.isInteger(n)) return 'Usá un número entero de centímetros'
  if (n < ALTURA_MIN || n > ALTURA_MAX) return `La altura tiene que estar entre ${ALTURA_MIN} y ${ALTURA_MAX} cm`
  return null
}

export function validateBasicField(field, value, today = getTodayLocal()) {
  switch (field) {
    case 'name':            return validateName(value)
    case 'genero':          return validateGenero(value)
    case 'fechaNacimiento': return validateFechaNacimiento(value, today)
    case 'pesoKg':          return validatePesoKg(value)
    case 'alturaCm':        return validateAlturaCm(value)
    default:                return null
  }
}

// Valor listo para guardar en Firestore: nombre sin espacios sobrantes, peso con 1 decimal y altura entera.
export function normalizeBasicField(field, value) {
  if (field === 'name') return String(value ?? '').trim()
  if (field === 'pesoKg') return Math.round(parseNumberInput(value) * 10) / 10
  if (field === 'alturaCm') return parseNumberInput(value)
  return value
}

// Campos básicos que faltan o no son válidos, en el orden del onboarding. genero 'otro' (perfiles viejos)
// cuenta como faltante.
export function missingBasicFields(profile, today = getTodayLocal()) {
  return BASIC_FIELDS.filter(f => validateBasicField(f, profile?.[f], today) != null)
}
