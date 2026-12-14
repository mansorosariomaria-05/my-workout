// Lesiones / limitaciones del perfil. `lesiones` es texto libre ('Ninguna' en perfiles del onboarding viejo que
// respondieron "No") y `lesionesYes` el booleano que guardaba ese onboarding. Configuración escribe los dos
// juntos (lesionesYesFor), así el aviso de FuerzaFlow sigue al texto.

// ¿El texto describe una lesión? Vacío o "Ninguna" (sin importar mayúsculas ni espacios) → no.
export function lesionesYesFor(text) {
  const t = String(text ?? '').trim()
  return t.length > 0 && t.toLowerCase() !== 'ninguna'
}

// Texto para el aviso "⚠️ Lesión: …" en cada ejercicio, o null. Hace falta un texto real y que lesionesYes no sea
// false (perfiles sin el booleano, si tienen texto, también muestran el aviso).
export function getLesionNotice(profile) {
  if (profile?.lesionesYes === false) return null
  return lesionesYesFor(profile?.lesiones) ? String(profile.lesiones).trim() : null
}
