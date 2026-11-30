// Campos opcionales del registro: lo que no se cargó se guarda como null ("sin dato"), nunca como un valor por
// defecto que después parezca real. Ver LOGICA_TECNICA.md sección 7.

const toNumber = (value) => (value === '' || value == null ? null : Number(value))

// Fatiga 1-10, o null si no se marcó.
export function fatigueToSave(value) {
  const n = toNumber(value)
  return n != null && Number.isFinite(n) && n >= 1 && n <= 10 ? n : null
}

// Minutos de una clase, o null si no se cargaron (vacío, 0 o no numérico).
export function classMinutesToSave(value) {
  const n = toNumber(value)
  return n != null && Number.isFinite(n) && n > 0 ? n : null
}
