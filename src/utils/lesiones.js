// Lesiones / limitaciones del perfil. `lesiones` es texto libre ('Ninguna' en perfiles del onboarding viejo que
// respondieron "No") y `lesionesYes` el booleano que guardaba ese onboarding. Los dos se guardan juntos
// (lesionesYesFor); hoy no los lee ningún cálculo.

// ¿El texto describe una lesión? Vacío o "Ninguna" (sin importar mayúsculas ni espacios) → no.
export function lesionesYesFor(text) {
  const t = String(text ?? '').trim()
  return t.length > 0 && t.toLowerCase() !== 'ninguna'
}
