// Constantes del motor del plan de carrera. Cada una lleva su fuente:
//   [A] meta-análisis o guía · [B] estudio grande · [C] práctica de entrenadores.
// Si cambiás un valor, actualizá LOGICA_TECNICA.md (sección "Motor del plan: carrera").
//
// El plan apunta a TERMINAR la carrera: solo hay corridas cortas y largas a ritmo cómodo, sin trabajo de velocidad
// (ni tempo, ni intervalos, ni zonas). El gimnasio va primero.

// Versión del motor guardada en data/plan (motorVersion). Un plan con otra versión se regenera al abrir el Inicio
// o /plan (las semanas pasadas se conservan como están).
export const MOTOR_VERSION = 2

export const DISTANCIAS = ['5K', '10K', '21K', '42K']

// Distancia de la competencia en km.
export const DISTANCIA_KM = { '5K': 5, '10K': 10, '21K': 21.1, '42K': 42.2 }

// Pico de la salida larga (la más larga del plan). [C]
export const LARGA_OBJETIVO_KM = { '5K': 7, '10K': 11, '21K': 18, '42K': 30 }

// Semanas de taper; la última es la de la carrera. [C, base Bosquet 2007: 2 semanas]
export const TAPER_SEMANAS = { '5K': 1, '10K': 1, '21K': 2, '42K': 3 }

// Carga de cada semana de taper respecto de la semana del pico.
// [A: Bosquet 2007, reducir el volumen 41-60 % sin cambiar la frecuencia]
export const TAPER_FACTORES = { 1: [0.55], 2: [0.70, 0.50], 3: [0.80, 0.65, 0.50] }

// Tope de seguridad: ninguna salida planificada supera 1,10 × la más larga de los 30 días anteriores (historial real
// y semanas ya planificadas). Manda sobre la progresión pareja. [B: Frandsen 2025]
export const PROGRESION_MAX = 1.10
export const VENTANA_DIAS = 30
// A nivel semana, "los 30 días anteriores" son las 4 semanas planificadas anteriores (no se asignan días).
export const VENTANA_SEMANAS = 4

// Semana liviana: cada 4ª semana, larga y cortas × 0,75. [C]
export const LIVIANA_CADA = 4
export const LIVIANA_FACTOR = 0.75

// El pico cae 3 semanas antes de la carrera cuando el plazo lo permite. Entre el pico y el taper (21K, 10K, 5K), la
// larga queda en el 85 % del pico. [C]
export const PICO_SEMANAS_ANTES = 3
export const CONSOLIDACION_FACTOR = 0.85

// Los km se redondean a 0,5 km.
export const REDONDEO_KM = 0.5

// Corrida corta: 45 % de la larga de la semana, entre 4 y 10 km. [C]
export const CORTA_FRACCION = 0.45
export const CORTA_MIN_KM = 4
export const CORTA_MAX_KM = 10

// Fase previa "empezar a correr": si la larga de referencia es menor a 3 km, 8 semanas de caminar y trotar hasta
// 30 minutos seguidos, y la progresión arranca después desde 4 km. [C]
export const PREVIA_UMBRAL_KM = 3
export const PREVIA_SEMANAS = 8
export const PREVIA_INICIO_KM = 4
// Programa semanal. km = estimación de la sesión (termina en 30 min de trote ≈ 3,7 km, así 4 km entra en el 10 %). [C]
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

// Hito "21K de práctica" (solo 42K): la primera semana en que la larga llega a 21 km; la semana anterior es liviana.
// [B: NYC Marathon 2017]
export const HITO_21K_KM = 21

// Reparto de la semana según la cantidad de días disponibles (gimnasio primero). combinadas = sesiones de gimnasio
// que llevan la corrida corta después, el mismo día. [C]
export const REPARTO_SEMANA = {
  2: { gimnasio: 1, cortas: 1, combinadas: 1 },
  3: { gimnasio: 2, cortas: 1, combinadas: 1 },
  4: { gimnasio: 3, cortas: 1, combinadas: 1 },
  5: { gimnasio: 3, cortas: 1, combinadas: 0 },
  6: { gimnasio: 3, cortas: 2, combinadas: 0 },
  7: { gimnasio: 3, cortas: 2, combinadas: 0 },
}
// Gimnasio: 'pesada' en general; en las últimas 8 semanas antes del taper, máximo 2 y 'mantenimiento'; en el taper
// (incluida la semana de la carrera), 1 y 'liviana'. [A: la fuerza pesada mejora la economía de carrera y reduce
// lesiones; sin pierna pesada en los últimos 7-10 días]
export const GIMNASIO_ULTIMAS_SEMANAS = 8
export const GIMNASIO_ULTIMAS_MAX = 2
export const GIMNASIO_TAPER = 1

// Ritmos (seg/km), desde la mediana de las corridas de Running de los últimos 60 días (sin competencias).
// Corta: base ± 10 s. Larga: base + 15 a + 45 s. Redondeo a 5 s. Con un tiempo reciente y sin historial de ritmo:
// ritmo de ese tiempo + 60 s. [C]
export const RITMO_DIAS = 60
export const RITMO_CORTA = [-10, 10]
export const RITMO_LARGA = [15, 45]
export const RITMO_REDONDEO = 5
export const RITMO_TIEMPO_RECIENTE_EXTRA = 60
export const RITMO_TEXTO_SIN_DATOS = 'a ritmo cómodo, que puedas hablar'

// Promedio semanal de referencia: últimas 4 semanas (28 días).
export const REF_SEMANAS = 4

export const FASE_LABEL = {
  previa: 'Empezar a correr', base: 'Base', construccion: 'Construcción', pico: 'Pico', taper: 'Taper', carrera: 'Semana de la carrera',
}
export const CORRIDA_LABEL = {
  corta: 'Corrida corta', larga: 'Corrida larga', competencia: 'Carrera', carrera_intermedia: 'Carrera', practica_21k: '21K de práctica', caminar_trotar: 'Caminar y trotar',
}
export const ETIQUETA_LABEL = {
  liviana: 'Semana liviana',
  practica_21k: '21K de práctica',
  bajamos: 'Bajamos la carga para llegar descansada',
  carrera: 'Semana de la carrera',
  previa: 'Empezar a correr',
  carrera_intermedia: 'Carrera', // en pantalla: "Carrera: 10K" o el nombre que puso la usuaria (textos.js)
}

// Carreras intermedias (respuestas.otrasCarreras) [C]: su semana es liviana; con 21K o más, la siguiente también.
// Antes, la larga sube para llegar al menos a distancia / 1,10 (siempre con el tope del 10 %).
export const CARRERA_LARGA_DESPUES_KM = 21
export const NOTA_CARRERA_SIN_PREPARACION = 'Es más larga que lo que venís corriendo: tomala tranquila'
