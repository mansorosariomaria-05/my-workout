// Reglas de running que se conservaron del motor del plan de carrera (eliminado el 17/12/2026) para reutilizarlas en
// el plan semanal. Cada una lleva su fuente: [A] meta-análisis o guía · [B] estudio grande · [C] práctica de
// entrenadores. Si cambiás un valor, actualizá LOGICA_TECNICA.md (sección "Reglas de running: utils/correr").

// Regla del 10 %: ninguna salida planificada supera 1,10 × la más larga de los 30 días anteriores. [B: Frandsen 2025]
export const PROGRESION_MAX = 1.10
export const VENTANA_DIAS = 30

// Promedio semanal de referencia: últimas 4 semanas (28 días).
export const REF_SEMANAS = 4

// Ritmos (seg/km), desde la mediana de las corridas de Running de los últimos 60 días (sin competencias).
// Corta: base ± 10 s. Larga: base + 15 a + 45 s. Redondeo a 5 s. [C]
export const RITMO_DIAS = 60
export const RITMO_CORTA = [-10, 10]
export const RITMO_LARGA = [15, 45]
export const RITMO_REDONDEO = 5
export const RITMO_TEXTO_SIN_DATOS = 'a ritmo cómodo, que puedas hablar'
