// Zonas del cuerpo para la pregunta "¿Querés enfocarte en alguna zona?" del cuestionario del plan
// (respuestas.prioridades: hasta 2 claves de ZONAS; [] = todo el cuerpo por igual). grupos: los grupos musculares
// del catálogo (data/exercises.js, MUSCLE_GROUPS) de cada zona. Por ahora las rutinas no lo usan.
export const ZONAS = {
  gluteos: { label: 'Glúteos', grupos: ['Glúteos'] },
  piernas: { label: 'Piernas', grupos: ['Cuádriceps', 'Isquios', 'Abductores', 'Aductores', 'Gemelos'] },
  espalda: { label: 'Espalda', grupos: ['Espalda'] },
  pecho:   { label: 'Pecho', grupos: ['Pecho'] },
  hombros: { label: 'Hombros', grupos: ['Hombros'] },
  brazos:  { label: 'Brazos', grupos: ['Bíceps', 'Tríceps'] },
  abdomen: { label: 'Abdomen', grupos: ['Abdominales', 'Core & Estabilidad'] },
}
export const ZONA_KEYS = Object.keys(ZONAS)
export const zonaLabel = (key) => ZONAS[key]?.label ?? key
