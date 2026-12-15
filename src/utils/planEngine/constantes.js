// Constantes del motor del plan de carrera. Cada una lleva su fuente:
//   [A] meta-análisis o guía · [B] estudio grande · [C] práctica de entrenadores.
// Si cambiás un valor, actualizá LOGICA_TECNICA.md (sección "Motor del plan: carrera").

export const DISTANCIAS = ['5K', '10K', '21K', '42K']

// Distancia de la competencia en km.
export const DISTANCIA_KM = { '5K': 5, '10K': 10, '21K': 21.1, '42K': 42.2 }

// Salida larga objetivo (la más larga del plan). [C]
export const LARGA_OBJETIVO_KM = { '5K': 7, '10K': 11, '21K': 18, '42K': 30 }

// Semanas de taper; la última es la de la carrera. [C, base Bosquet 2007: 2 semanas]
export const TAPER_SEMANAS = { '5K': 1, '10K': 1, '21K': 2, '42K': 3 }

// Volumen de cada semana de taper respecto de la última semana previa al taper.
// [A: Bosquet 2007, reducir el volumen 41-60 % sin cambiar frecuencia ni intensidad]
export const TAPER_FACTORES = { 1: [0.55], 2: [0.70, 0.50], 3: [0.80, 0.65, 0.50] }

// Ninguna salida planificada supera 1,10 × la salida más larga de los 30 días anteriores (historial real y semanas
// ya planificadas). [B: Frandsen 2025]
export const PROGRESION_MAX = 1.10
export const VENTANA_DIAS = 30
// A nivel semana, "los 30 días anteriores" son las 4 semanas planificadas anteriores (no se asignan días).
export const VENTANA_SEMANAS = 4

// Descarga: cada 4ª semana, larga y km × 0,75. [C]
export const DESCARGA_CADA = 4
export const DESCARGA_FACTOR = 0.75

// Fase previa "empezar a correr": si la larga de referencia es menor a 3 km, 8 semanas de caminata y trote hasta
// 30 minutos seguidos, y la progresión arranca después desde 4 km. [C]
export const PREVIA_UMBRAL_KM = 3
export const PREVIA_SEMANAS = 8
export const PREVIA_INICIO_KM = 4
// Programa semanal (3 sesiones iguales). km = estimación de la sesión (crece ≤ 10 % por semana y termina en
// 30 min de trote ≈ 3,7 km, así la primera salida de 4 km queda dentro del 10 %). [C]
export const PREVIA_PROGRAMA = [
  { nota: '8 × (1 min trote + 2 min caminata)', minutos: 24, km: 1.9 },
  { nota: '6 × (2 min trote + 2 min caminata)', minutos: 24, km: 2.1 },
  { nota: '5 × (3 min trote + 2 min caminata)', minutos: 25, km: 2.3 },
  { nota: '4 × (5 min trote + 2 min caminata)', minutos: 28, km: 2.5 },
  { nota: '3 × (8 min trote + 2 min caminata)', minutos: 30, km: 2.8 },
  { nota: '2 × (12 min trote + 2 min caminata)', minutos: 28, km: 3.0 },
  { nota: '2 × (15 min trote + 1 min caminata)', minutos: 32, km: 3.4 },
  { nota: '30 min de trote seguidos', minutos: 30, km: 3.7 },
]

// Corridas por semana: 3; 4 solo si ya corrió 21K, hace ≥ 40 km por semana y tiene ≥ 5 días disponibles.
// [B: los debutantes con 4 o más salidas por semana se lesionaron más]
export const CORRIDAS_SEMANA = 3
export const CORRIDAS_SEMANA_MAX = 4
export const CUATRO_MIN_KM_SEMANA = 40
export const CUATRO_MIN_DIAS = 5

// Calidad: máximo 2 sesiones por semana, 1 en base y en descarga; ~80 % de los km en zona 1 (los km de calidad,
// incluido el bloque a ritmo de carrera de la larga, ≤ 20 % del total). [A: Seiler, distribución 80/20]
export const CALIDAD_MAX = 2
export const CALIDAD_BASE = 1
export const CALIDAD_MAX_FRACCION = 0.20
// Por debajo de este largo una sesión de calidad no tiene sentido: se reemplaza por una suave. [C]
export const CALIDAD_MIN_KM = 1.5
// Rotación de la calidad: 21K/42K más tempo que intervalos (piramidal); 5K/10K más intervalos. [A]
export const ROTACION_CALIDAD = {
  larga: ['tempo', 'tempo', 'intervalos'],
  corta: ['intervalos', 'intervalos', 'tempo'],
}

// Proporciones de cada salida respecto de la larga de la semana. [C]
export const SUAVE_MAX_FRACCION_LARGA = 0.60 // las suaves miden como máximo el 60 % de la larga
export const SUAVE_FRACCION_LARGA = 0.50
export const CALIDAD_FRACCION_LARGA = 0.30
export const RITMO_LARGA_PICO = 0.15 // bloque a ritmo de carrera dentro de la larga en pico (21K/42K)
export const RITMO_TAPER_FRACCION = 0.15 // ritmo de carrera en taper y semana de la carrera
export const RITMO_MIN_KM = 1 // menos que esto: aceleraciones dentro de un regenerativo

// Fases (proporción de las semanas sin la fase previa). [C]
export const FASE_BASE_FRACCION = 0.33
export const FASE_PICO_FRACCION = 0.15
export const PICO_MAX_SEMANAS = 4
// La salida más larga, 3 semanas antes de la carrera cuando el plazo lo permite. [C]
export const PICO_SEMANAS_ANTES = 3

// Hito "Primer 21K" para quien va a 42K sin haber corrido 21K. [B: NYC Marathon 2017]
export const HITO_21K_KM = 21

// Fuerza por fase. [A: la fuerza pesada y la pliometría mejoran la economía de carrera; la fuerza reduce lesiones]
// En taper y semana de la carrera, liviana: sin pierna pesada en los últimos 7-10 días.
export const FUERZA_POR_FASE = {
  previa:       { sesiones: 2, enfoque: 'pesada' },
  base:         { sesiones: 2, enfoque: 'pesada' },
  construccion: { sesiones: 2, enfoque: 'pesada' },
  pico:         { sesiones: 1, enfoque: 'mantenimiento' },
  taper:        { sesiones: 1, enfoque: 'liviana' },
  carrera:      { sesiones: 1, enfoque: 'liviana' },
}

// Promedio semanal de referencia: últimas 4 semanas (28 días).
export const REF_SEMANAS = 4

export const FASE_LABEL = {
  previa: 'Empezar a correr', base: 'Base', construccion: 'Construcción', pico: 'Pico', taper: 'Taper', carrera: 'Semana de la carrera',
}
export const CORRIDA_LABEL = {
  suave: 'Suave', larga: 'Larga', regenerativo: 'Regenerativo', tempo: 'Tempo', intervalos: 'Intervalos',
  ritmo_carrera: 'Ritmo de carrera', competencia: 'Carrera',
}
export const TIPOS_CALIDAD = ['tempo', 'intervalos', 'ritmo_carrera']
