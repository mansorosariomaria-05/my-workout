export const MUSCLE_GROUPS = [
  'Glúteos', 'Isquios', 'Cuádriceps', 'Abductores', 'Aductores', 'Gemelos',
  'Espalda', 'Pecho', 'Hombros', 'Tríceps', 'Bíceps',
  'Abdominales', 'Core & Estabilidad',
  'Movilidad',
]

// Grupos que se entrenan (sin "Movilidad"): chips del generador y músculo de los ejercicios propios.
export const STRENGTH_MUSCLE_GROUPS = MUSCLE_GROUPS.filter(m => m !== 'Movilidad')

// tipo: 'fuerza' | 'pliometria' | 'movilidad' (por defecto 'fuerza'); runner: útil para corredores (por defecto false).
// cargaLumbar (opcional, por defecto false): ejercicio con carga axial alta sobre la zona lumbar. Hoy solo lo tienen
// cua_01 (Sentadilla Libre) e isq_01 (Peso muerto convencional). El generador los saca si el plan tiene evitar.espalda.
// cargaEspaldaBaja (opcional, por defecto false): carga sostenida sobre la espalda baja (todas las bisagras y los remos
// inclinados sin apoyo del pecho ni del brazo). Nunca van dos seguidos (hardRulesOk) ni en el mismo par (superseries.js).
// Solo los de tipo 'fuerza' entran en las rutinas automáticas (ver utils/exerciseTipo.js).
const CATALOG = [
  // GLÚTEOS
  { id: 'glut_01', name: 'Hip Thrust', muscle: 'Glúteos', group: 'Glúteo mayor', level: 'A', equip: 'Barra/Mancuerna', alt: 'Puente de Glúteo', secondary: 'Isquios', pattern: 'empuje_cadera', unilateral: false, unit: 'reps' },
  { id: 'glut_02', name: 'Hip Thrust a una pierna', muscle: 'Glúteos', group: 'Glúteo mayor', level: 'B', equip: 'Barra/Mancuerna', alt: 'Puente de Glúteo unilateral', secondary: 'Isquios', pattern: 'empuje_cadera', unilateral: true, unit: 'reps', runner: true },
  { id: 'glut_03', name: 'Kettlebell swing', muscle: 'Glúteos', group: 'Isquios', level: 'A', equip: 'Kettlebell', alt: 'Peso muerto B-stance', secondary: 'Core', pattern: 'bisagra', unilateral: false, unit: 'reps', cargaEspaldaBaja: true },
  { id: 'glut_04', name: 'Sentadillas búlgaras', muscle: 'Glúteos', group: 'Glúteo mayor', level: 'B', equip: 'Mancuernas', alt: 'Estocada en el lugar', secondary: 'Cuádriceps', pattern: 'zancada', unilateral: true, unit: 'reps', runner: true },
  { id: 'glut_05', name: 'Step-ups al cajón alto', muscle: 'Glúteos', group: 'Glúteo mayor', level: 'B', equip: 'Cajón / Cajón + Mancuernas', alt: 'Zancadas atrás', secondary: 'Cuádriceps', pattern: 'zancada', unilateral: true, unit: 'reps', runner: true },
  { id: 'glut_06', name: 'Zancadas atrás', muscle: 'Glúteos', group: 'Glúteo mayor', level: 'B', equip: 'Mancuernas', alt: 'Estocada sin peso', secondary: 'Cuádriceps', pattern: 'zancada', unilateral: true, unit: 'reps' },
  { id: 'glut_07', name: 'Puente de Glúteo', muscle: 'Glúteos', group: 'Glúteo mayor', level: 'C', equip: 'Sin equipamiento', alt: 'Hip Thrust con mancuerna', secondary: 'Isquios', pattern: 'empuje_cadera', unilateral: false, unit: 'reps' },
  { id: 'glut_10', name: 'Patada de glúteo', muscle: 'Glúteos', group: 'Glúteo mayor', level: 'C', equip: 'Tobilleras/Polea/Banda', alt: 'Patada en cuadrupedia sin peso', secondary: 'Isquios', pattern: 'extension_cadera', unilateral: false, unit: 'reps' },
  { id: 'glut_reverse_frog', name: 'Reverse frog en banco', muscle: 'Glúteos', group: 'Glúteo mayor', level: 'B', equip: 'Sin equipamiento', alt: 'Patada de glúteo en cuadrupedia', secondary: 'Isquios', pattern: 'extension_cadera', unilateral: false, unit: 'reps' },
  { id: 'isq_03', name: 'Sentadilla con puntas sobre disco', muscle: 'Glúteos', group: 'Glúteo mayor', level: 'B', equip: 'Sin equipamiento', alt: 'Sentadilla goblet', secondary: 'Cuádriceps', pattern: 'sentadilla', unilateral: false, unit: 'reps' },

  // ISQUIOS
  { id: 'isq_01', name: 'Peso muerto convencional', muscle: 'Isquios', group: 'Isquios / Glúteo', level: 'A', equip: 'Barra', alt: 'Peso muerto B-stance', secondary: 'Espalda baja', pattern: 'bisagra', unilateral: false, unit: 'reps', cargaLumbar: true, cargaEspaldaBaja: true },
  { id: 'isq_02', name: 'Peso muerto B-stance', muscle: 'Isquios', group: 'Isquios', level: 'A', equip: 'Mancuernas', alt: 'Landmine RDL', secondary: 'Glúteo mayor', pattern: 'bisagra', unilateral: true, unit: 'reps', runner: true, cargaEspaldaBaja: true },
  { id: 'isq_04', name: 'Curl femoral fitball', muscle: 'Isquios', group: 'Isquios', level: 'C', equip: 'Fitball', alt: 'Puente pies elevados', secondary: 'Core', pattern: 'curl_femoral', unilateral: false, unit: 'reps' },
  { id: 'isq_05', name: 'Puente pies elevados', muscle: 'Isquios', group: 'Isquios', level: 'C', equip: 'Banco', alt: 'Puente de Glúteo', secondary: 'Glúteos', pattern: 'empuje_cadera', unilateral: false, unit: 'reps' },
  { id: 'isq_06', name: 'Curl femoral acostado', muscle: 'Isquios', group: 'Isquios', level: 'C', equip: 'Máquina', alt: 'Curl femoral fitball', secondary: 'Gemelos', pattern: 'curl_femoral', unilateral: false, unit: 'reps' },
  { id: 'isq_08', name: 'Nordic Curl', muscle: 'Isquios', group: 'Isquios', level: 'B', equip: 'Sin equipamiento', alt: 'Curl femoral fitball', secondary: 'Core', pattern: 'curl_femoral', unilateral: false, unit: 'reps', runner: true },
  { id: 'hiperextensiones', name: 'Hiperextensiones', muscle: 'Isquios', group: 'Isquios / Lumbar', level: 'C', equip: 'Banco Romano', alt: 'Buenos días con mancuerna', secondary: 'Glúteos / Lumbar', pattern: 'bisagra', unilateral: false, unit: 'reps', cargaEspaldaBaja: true },
  { id: 'landmine-rdl', name: 'Landmine RDL', muscle: 'Isquios', group: 'Isquios', level: 'B', equip: 'Barra + soporte landmine', alt: 'Peso muerto B-stance', secondary: 'Glúteos', pattern: 'bisagra', unilateral: false, unit: 'reps', cargaEspaldaBaja: true },

  // CUÁDRICEPS
  { id: 'cua_01', name: 'Sentadilla Libre', muscle: 'Cuádriceps', group: 'Cuádriceps', level: 'A', equip: 'Barra', alt: 'Sentadilla goblet', secondary: 'Glúteos / Core', pattern: 'sentadilla', unilateral: false, unit: 'reps', cargaLumbar: true },
  { id: 'cua_02', name: 'Prensa', muscle: 'Cuádriceps', group: 'Cuádriceps', level: 'A', equip: 'Máquina', alt: 'Sentadilla goblet', secondary: 'Glúteos', pattern: 'sentadilla', unilateral: false, unit: 'reps' },
  { id: 'cua_03', name: 'Sentadilla goblet', muscle: 'Cuádriceps', group: 'Cuádriceps', level: 'B', equip: 'Mancuerna', alt: 'Sentadilla sin peso', secondary: 'Glúteos', pattern: 'sentadilla', unilateral: false, unit: 'reps' },
  { id: 'cua_04', name: 'Estocada en el lugar', muscle: 'Cuádriceps', group: 'Cuádriceps', level: 'B', equip: 'Mancuernas', alt: 'Estocada sin peso', secondary: 'Glúteo mayor', pattern: 'zancada', unilateral: true, unit: 'reps' },
  { id: 'cua_05', name: 'Estocadas caminando', muscle: 'Cuádriceps', group: 'Cuádriceps', level: 'B', equip: 'Mancuernas', alt: 'Estocada en el lugar', secondary: 'Glúteos', pattern: 'zancada', unilateral: true, unit: 'reps' },
  { id: 'cua_06', name: 'Sentadilla con talones sobre disco', muscle: 'Cuádriceps', group: 'Cuádriceps', level: 'B', equip: 'Disco', alt: 'Sentadilla goblet', secondary: 'Core', pattern: 'sentadilla', unilateral: false, unit: 'reps' },
  { id: 'cua_07', name: 'Sentadilla isométrica', muscle: 'Cuádriceps', group: 'Cuádriceps', level: 'C', equip: 'Pared', alt: 'Sentadilla Goblet', secondary: 'Abductores', pattern: 'sentadilla', unilateral: false, unit: 'secs' },
  { id: 'cua_08', name: 'Extensión Cuádriceps', muscle: 'Cuádriceps', group: 'Cuádriceps', level: 'C', equip: 'Máquina', alt: 'Sentadilla isométrica', secondary: '—', pattern: 'extension_rodilla', unilateral: false, unit: 'reps' },
  { id: 'cua_09', name: 'Hack Squat', muscle: 'Cuádriceps', group: 'Cuádriceps', level: 'A', equip: 'Máquina', alt: 'Sentadilla talones elevados', secondary: 'Glúteos', pattern: 'sentadilla', unilateral: false, unit: 'reps' },

  // ABDUCTORES
  { id: 'abd_01', name: 'Caminata lateral con banda', muscle: 'Abductores', group: 'Glúteo medio', level: 'B', equip: 'Banda elástica', alt: 'Paso lateral sin banda', secondary: 'Glúteo mayor', pattern: 'abduccion', unilateral: false, unit: 'reps' },
  { id: 'abd_02', name: 'Apertura y cierre de piernas con tobilleras', muscle: 'Abductores', group: 'Glúteo menor', level: 'C', equip: 'Tobilleras', alt: 'Abducción lateral en suelo', secondary: 'TFL', pattern: 'abduccion', unilateral: false, unit: 'reps' },
  { id: 'abd_03', name: 'Abducción en cuadrupedia', muscle: 'Abductores', group: 'Glúteo medio', level: 'C', equip: 'Tobilleras', alt: 'Abducción sin tobilleras', secondary: 'Core', pattern: 'abduccion', unilateral: false, unit: 'reps' },
  { id: 'abd_04', name: 'Hip Abduction de pie con banda', muscle: 'Abductores', group: 'Glúteo medio', level: 'C', equip: 'Banda elástica', alt: 'Abducción lateral en suelo', secondary: 'TFL', pattern: 'abduccion', unilateral: false, unit: 'reps' },
  { id: 'glut_08', name: 'Abducción con banda', muscle: 'Abductores', group: 'Glúteo medio', level: 'C', equip: 'Banda elástica', alt: 'Abducción en cuadrupedia', secondary: 'Glúteo menor', pattern: 'abduccion', unilateral: false, unit: 'reps' },
  { id: 'glut_09', name: 'Clamshell', muscle: 'Abductores', group: 'Glúteo medio', level: 'C', equip: 'Banda elástica', alt: 'Clamshell sin banda', secondary: 'Core lateral', pattern: 'abduccion', unilateral: false, unit: 'reps' },
  { id: 'glut_patada_lateral', name: 'Patada lateral con tobillera (de pie o de costado)', muscle: 'Abductores', group: 'Glúteo menor', level: 'C', equip: 'Tobilleras', alt: 'Abducción en suelo con banda', secondary: 'TFL', pattern: 'abduccion', unilateral: false, unit: 'reps' },
  { id: 'glut_abd_pausa', name: 'Plancha lateral en banco con abducción', muscle: 'Abductores', group: 'Glúteo medio', level: 'B', equip: 'Sin equipamiento / Banda', alt: 'Hip Abduction de pie con banda', secondary: 'Glúteo mayor', pattern: 'abduccion', unilateral: false, unit: 'reps' },

  // ADUCTORES
  { id: 'adu_01', name: 'Plancha Copenhague', muscle: 'Aductores', group: 'Aductores', level: 'C', equip: 'Sin equipamiento / Banco', alt: 'Aducción de pie con banda o polea', secondary: 'Oblicuos', pattern: 'aduccion', unilateral: true, unit: 'secs', runner: true },
  { id: 'adu_02', name: 'Aducción en máquina', muscle: 'Aductores', group: 'Aductores', level: 'C', equip: 'Máquina', alt: 'Aducción de pie con banda o polea', secondary: 'Grácil / Pectíneo', pattern: 'aduccion', unilateral: false, unit: 'reps' },
  { id: 'adu_03', name: 'Aducción de pie con banda o polea', muscle: 'Aductores', group: 'Aductores', level: 'C', equip: 'Banda/Polea', alt: 'Aducción en máquina', secondary: 'Core', pattern: 'aduccion', unilateral: true, unit: 'reps' },
  { id: 'adu_04', name: 'Sentadilla sumo con mancuerna', muscle: 'Aductores', group: 'Aductor mayor', level: 'B', equip: 'Mancuerna', alt: 'Sentadilla goblet', secondary: 'Glúteos', pattern: 'sentadilla', unilateral: false, unit: 'reps' },

  // GEMELOS
  { id: 'gem_01', name: 'Salto a la soga', muscle: 'Gemelos', group: 'Gemelos', level: 'C', equip: 'Soga para saltar', alt: 'Salto en el lugar', secondary: 'Cardio', pattern: 'gemelos', unilateral: false, unit: 'reps' },
  { id: 'gem_02', name: 'Elevación de talones de pie', muscle: 'Gemelos', group: 'Gemelos', level: 'C', equip: 'Escalón/Mancuerna', alt: 'Elevación en suelo', secondary: 'Sóleo', pattern: 'gemelos', unilateral: false, unit: 'reps', runner: true },
  { id: 'gem_03', name: 'Elevación de talones sentada', muscle: 'Gemelos', group: 'Sóleo', level: 'C', equip: 'Mancuerna en rodillas', alt: 'Elevación en suelo', secondary: 'Gemelos', pattern: 'gemelos', unilateral: false, unit: 'reps', runner: true },
  { id: 'gem_04', name: 'Prensa en punta de pies', muscle: 'Gemelos', group: 'Gemelos', level: 'C', equip: 'Máquina de prensa', alt: 'Elevación de talones en suelo', secondary: 'Sóleo', pattern: 'gemelos', unilateral: false, unit: 'reps' },
  { id: 'gem_05', name: 'Elevación de talones a una pierna', muscle: 'Gemelos', group: 'Gemelos / Sóleo', level: 'C', equip: 'Escalón/Mancuerna', alt: 'Elevación de talones de pie', secondary: 'Tobillo', pattern: 'gemelos', unilateral: true, unit: 'reps', runner: true },
  { id: 'gem_06', name: 'Elevación de tibial anterior', muscle: 'Gemelos', group: 'Tibial anterior', level: 'C', equip: 'Sin equipamiento', alt: 'Caminata en talones', secondary: 'Tobillo', pattern: 'gemelos', unilateral: false, unit: 'reps', runner: true },

  // ESPALDA
  { id: 'esp_01', name: 'Dominadas', muscle: 'Espalda', group: 'Dorsal ancho', level: 'A', equip: 'Barra dominadas', alt: 'Jalón al pecho', secondary: 'Bíceps', pattern: 'traccion_vertical', unilateral: false, unit: 'reps' },
  { id: 'esp_02', name: 'Remo con barra', muscle: 'Espalda', group: 'Dorsal / Romboides', level: 'A', equip: 'Barra', alt: 'Remo con Mancuerna', secondary: 'Trapecio', pattern: 'traccion_horizontal', unilateral: false, unit: 'reps', cargaEspaldaBaja: true },
  { id: 'esp_03', name: 'Jalón al pecho', muscle: 'Espalda', group: 'Dorsal ancho', level: 'A', equip: 'Polea', alt: 'Dominadas', secondary: 'Bíceps', pattern: 'traccion_vertical', unilateral: false, unit: 'reps' },
  { id: 'esp_04', name: 'Remo polea baja', muscle: 'Espalda', group: 'Romboides + Trapecio', level: 'A', equip: 'Polea', alt: 'Remo con Mancuerna', secondary: 'Dorsal', pattern: 'traccion_horizontal', unilateral: false, unit: 'reps' },
  { id: 'esp_05', name: 'Remo con Mancuerna', muscle: 'Espalda', group: 'Dorsal ancho', level: 'B', equip: 'Mancuerna', alt: 'Remo en polea', secondary: 'Bíceps', pattern: 'traccion_horizontal', unilateral: true, unit: 'reps' },
  { id: 'esp_06', name: 'Remo en prono', muscle: 'Espalda', group: 'Trapecio + Deltoides', level: 'B', equip: 'Banco + Mancuernas', alt: 'Remo con Mancuerna', secondary: 'Trapecio medio', pattern: 'traccion_horizontal', unilateral: false, unit: 'reps' },
  { id: 'esp_07', name: 'Face Pull', muscle: 'Espalda', group: 'Trapecio medio', level: 'C', equip: 'Polea/Banda elástica', alt: 'Face Pull con banda', secondary: 'Deltoides post.', pattern: 'deltoides_posterior', unilateral: false, unit: 'reps' },

  // PECHO
  { id: 'pec_01', name: 'Press de Banca', muscle: 'Pecho', group: 'Pectoral mayor', level: 'A', equip: 'Banco + Barra', alt: 'Flexiones de brazos', secondary: 'Tríceps / Hombro', pattern: 'empuje_horizontal', unilateral: false, unit: 'reps' },
  { id: 'cruces-polea', name: 'Cruces en Polea', muscle: 'Pecho', group: 'Pectoral mayor', level: 'C', equip: 'Polea', alt: 'Aperturas con Mancuernas', secondary: 'Hombro ant.', pattern: 'aperturas', unilateral: false, unit: 'reps' },
  { id: 'pec_02', name: 'Press inclinado mancuernas', muscle: 'Pecho', group: 'Pectoral superior', level: 'A', equip: 'Banco inclinado + Mancuernas', alt: 'Flexiones inclinadas', secondary: 'Tríceps', pattern: 'empuje_horizontal', unilateral: false, unit: 'reps' },
  { id: 'pec_03', name: 'Flexiones de brazos', muscle: 'Pecho', group: 'Pectoral mayor', level: 'B', equip: 'Sin equipamiento', alt: 'Flexiones en rodillas', secondary: 'Tríceps', pattern: 'empuje_horizontal', unilateral: false, unit: 'reps' },
  { id: 'pec_04', name: 'Aperturas mancuernas', muscle: 'Pecho', group: 'Pectoral mayor', level: 'C', equip: 'Banco + Mancuernas', alt: 'Aperturas en suelo', secondary: 'Hombro ant.', pattern: 'aperturas', unilateral: false, unit: 'reps' },

  // HOMBROS
  { id: 'hom_01', name: 'Press hombros', muscle: 'Hombros', group: 'Deltoides anterior', level: 'A', equip: 'Mancuernas/Barra', alt: 'Press con banda', secondary: 'Tríceps', pattern: 'empuje_vertical', unilateral: false, unit: 'reps' },
  { id: 'hom_02', name: 'Elevaciones laterales', muscle: 'Hombros', group: 'Deltoides lateral', level: 'C', equip: 'Mancuernas', alt: 'Elevaciones con banda', secondary: 'Trapecio sup.', pattern: 'elevacion_lateral', unilateral: false, unit: 'reps' },
  { id: 'hom_03', name: 'Vuelo posterior', muscle: 'Hombros', group: 'Deltoides posterior', level: 'C', equip: 'Mancuernas', alt: 'Vuelo posterior con banda', secondary: 'Romboides', pattern: 'deltoides_posterior', unilateral: false, unit: 'reps' },
  { id: 'hom_05', name: 'Arnold Press', muscle: 'Hombros', group: 'Deltoides completo', level: 'B', equip: 'Mancuernas', alt: 'Press de hombros unilateral', secondary: 'Tríceps', pattern: 'empuje_vertical', unilateral: false, unit: 'reps' },
  { id: 'hom_06', name: 'Press de hombros unilateral', muscle: 'Hombros', group: 'Deltoides anterior', level: 'C', equip: 'Mancuerna', alt: 'Press hombros', secondary: 'Core', pattern: 'empuje_vertical', unilateral: true, unit: 'reps' },

  // TRÍCEPS
  { id: 'tri_01', name: 'Fondos de banco', muscle: 'Tríceps', group: 'Tríceps', level: 'B', equip: 'Banco', alt: 'Fondos en suelo', secondary: 'Pecho / Hombro', pattern: 'triceps', unilateral: false, unit: 'reps' },
  { id: 'tri_02', name: 'Copa tríceps', muscle: 'Tríceps', group: 'Tríceps largo', level: 'C', equip: 'Mancuerna', alt: 'Copa con banda', secondary: 'Tríceps', pattern: 'triceps', unilateral: false, unit: 'reps' },
  { id: 'tri_03', name: 'Kick-back tríceps', muscle: 'Tríceps', group: 'Tríceps', level: 'C', equip: 'Mancuernas', alt: 'Extensión con banda', secondary: 'Tríceps lateral', pattern: 'triceps', unilateral: false, unit: 'reps' },
  { id: 'tri_04', name: 'Extensión de tríceps con banda hacia abajo', muscle: 'Tríceps', group: 'Tríceps completo', level: 'C', equip: 'Banda elástica', alt: 'Tríceps banda', secondary: 'Tríceps', pattern: 'triceps', unilateral: false, unit: 'reps' },
  { id: 'tri_05', name: 'Press Francés', muscle: 'Tríceps', group: 'Tríceps largo', level: 'C', equip: 'Barra EZ / Mancuernas', alt: 'Copa tríceps', secondary: 'Tríceps medial', pattern: 'triceps', unilateral: false, unit: 'reps' },
  { id: 'tri_06', name: 'Extensión en Polea', muscle: 'Tríceps', group: 'Tríceps completo', level: 'C', equip: 'Polea', alt: 'Tríceps banda elástica', secondary: 'Tríceps lateral', pattern: 'triceps', unilateral: false, unit: 'reps' },

  // BÍCEPS
  { id: 'bic_01', name: 'Curl en barra Z', muscle: 'Bíceps', group: 'Bíceps / Braquial', level: 'B', equip: 'Barra Z', alt: 'Curl mancuernas', secondary: 'Braquial', pattern: 'biceps', unilateral: false, unit: 'reps' },
  { id: 'bic_02', name: 'Curl mancuernas', muscle: 'Bíceps', group: 'Bíceps', level: 'C', equip: 'Mancuernas', alt: 'Curl con banda', secondary: 'Antebrazo', pattern: 'biceps', unilateral: false, unit: 'reps' },
  { id: 'bic_03', name: 'Curl martillo', muscle: 'Bíceps', group: 'Bíceps / Braquial', level: 'C', equip: 'Mancuernas', alt: 'Curl martillo con banda', secondary: 'Antebrazo', pattern: 'biceps', unilateral: false, unit: 'reps' },
  { id: 'bic_04', name: 'Curl concentrado', muscle: 'Bíceps', group: 'Bíceps', level: 'C', equip: 'Mancuerna', alt: 'Curl con banda', secondary: 'Bíceps', pattern: 'biceps', unilateral: true, unit: 'reps' },

  // ABDOMINALES
  { id: 'abs_01', name: 'Rueda abdominal',          muscle: 'Abdominales', zone: 'Superior', group: 'Recto abdominal',     level: 'B', equip: 'Rueda abdominal',       alt: 'Plancha con flexión',         secondary: 'Serrato', pattern: 'core_antiextension', unilateral: false, unit: 'reps' },
  { id: 'abs_02', name: 'Plancha arriba-abajo',      muscle: 'Abdominales', zone: 'Superior', group: 'Core',               level: 'B', equip: 'Sin equipamiento',      alt: 'La Plancha',                  secondary: 'Pecho', pattern: 'core_antiextension', unilateral: false, unit: 'reps' },
  { id: 'abs_03', name: 'Crunch',                    muscle: 'Abdominales', zone: 'Superior', group: 'Recto abdominal',     level: 'C', equip: 'Sin equipamiento',      alt: 'Bicycle Crunch',              secondary: 'Core', pattern: 'core_flexion', unilateral: false, unit: 'reps' },
  { id: 'abs_04', name: 'Bicycle Crunch',            muscle: 'Abdominales', zone: 'Superior', group: 'Oblicuos',            level: 'C', equip: 'Sin equipamiento',      alt: 'Bicycle lento',               secondary: 'Recto abdominal', pattern: 'core_flexion', unilateral: false, unit: 'reps' },
  { id: 'abs_05', name: 'One arm toe touch',         muscle: 'Abdominales', zone: 'Superior', group: 'Oblicuos',            level: 'C', equip: 'Sin equipamiento',      alt: 'Scissors Abs',                secondary: 'Recto abdominal', pattern: 'core_flexion', unilateral: false, unit: 'reps' },
  { id: 'abi_01', name: 'Mountain Climber',          muscle: 'Abdominales', zone: 'Inferior', group: 'Core / Flexores',     level: 'B', equip: 'Sin equipamiento',      alt: 'Mountain Climber lento',      secondary: 'Cardio', pattern: 'core_antiextension', unilateral: false, unit: 'reps' },
  { id: 'abi_02', name: 'Elevación de piernas colgado', muscle: 'Abdominales', zone: 'Inferior', group: 'Recto abdominal inf.', level: 'B', equip: 'Barra dominadas', alt: 'Reverse Crunch',              secondary: 'Flexores', pattern: 'core_flexion', unilateral: false, unit: 'reps' },
  { id: 'abi_03', name: 'Reverse Crunch',            muscle: 'Abdominales', zone: 'Inferior', group: 'Recto abdominal inf.', level: 'C', equip: 'Sin equipamiento',     alt: 'Elevación de piernas colgado', secondary: 'Core', pattern: 'core_flexion', unilateral: false, unit: 'reps' },
  { id: 'abi_04', name: 'Tijeras (frontal o cruzada)', muscle: 'Abdominales', zone: 'Inferior', group: 'Recto abdominal inf.', level: 'C', equip: 'Sin equipamiento',     alt: 'Scissors lento',              secondary: 'Flexores', pattern: 'core_flexion', unilateral: false, unit: 'reps' },
  { id: 'obl_01', name: 'Giros rusos',               muscle: 'Abdominales', zone: 'Oblicuos', group: 'Oblicuos',            level: 'C', equip: 'Sin equipamiento/Pesa', alt: 'Giros sin peso',              secondary: 'Recto abdominal', pattern: 'core_rotacion', unilateral: false, unit: 'reps' },
  { id: 'obl_02', name: 'Rolling Plank',             muscle: 'Abdominales', zone: 'Oblicuos', group: 'Oblicuos / Core',     level: 'C', equip: 'Sin equipamiento',      alt: 'Plancha lateral estática',    secondary: 'Core', pattern: 'core_rotacion', unilateral: false, unit: 'reps' },
  { id: 'obl_03', name: 'Plancha lateral',           muscle: 'Abdominales', zone: 'Oblicuos', group: 'Oblicuos',            level: 'C', equip: 'Sin equipamiento',      alt: 'Plancha lateral rodilla',     secondary: 'Core', pattern: 'core_rotacion', unilateral: false, unit: 'secs' },
  { id: 'obl_04', name: 'Dead Bug',                  muscle: 'Core & Estabilidad',            group: 'Core profundo',       level: 'D', equip: 'Sin equipamiento',      alt: 'Dead Bug simplificado',       secondary: 'Core', pattern: 'core_antiextension', unilateral: false, unit: 'reps' },

  // CORE & ESTABILIDAD
  { id: 'cor_01', name: 'La Plancha', muscle: 'Core & Estabilidad', group: 'Core profundo', level: 'D', equip: 'Sin equipamiento', alt: 'Plancha en rodillas', secondary: 'Glúteos', pattern: 'core_antiextension', unilateral: false, unit: 'secs' },
  { id: 'cor_02', name: 'Press Pallof', muscle: 'Core & Estabilidad', group: 'Core anti-rotación', level: 'D', equip: 'Banda/Polea', alt: 'Plancha lateral', secondary: 'Oblicuos', pattern: 'core_rotacion', unilateral: false, unit: 'reps' },
  { id: 'cor_03', name: 'Bird Dog', muscle: 'Core & Estabilidad', group: 'Core profundo', level: 'D', equip: 'Sin equipamiento', alt: 'Bird Dog simplificado', secondary: 'Lumbar', pattern: 'core_antiextension', unilateral: false, unit: 'reps' },
  { id: 'cor_04', name: 'Hollow Body Hold', muscle: 'Core & Estabilidad', group: 'Core profundo', level: 'D', equip: 'Sin equipamiento', alt: 'La Plancha', secondary: 'Recto abdominal', pattern: 'core_antiextension', unilateral: false, unit: 'secs' },
  { id: 'plancha-arrastre-mancuerna', name: 'Plancha con Arrastre de Mancuerna', muscle: 'Core & Estabilidad', group: 'Core profundo', level: 'D', equip: 'Mancuerna', alt: 'La Plancha', secondary: 'Oblicuos', pattern: 'core_rotacion', unilateral: false, unit: 'reps' },
  { id: 'cor_05', name: 'Paseo del granjero', muscle: 'Core & Estabilidad', group: 'Core global', level: 'D', equip: 'Mancuernas / Kettlebell', alt: 'La Plancha', secondary: 'Agarre / Trapecio', pattern: 'carga', unilateral: false, unit: 'secs' },
  { id: 'cor_06', name: 'Paseo de maleta', muscle: 'Core & Estabilidad', group: 'Core lateral', level: 'D', equip: 'Mancuerna / Kettlebell', alt: 'Plancha lateral', secondary: 'Oblicuos / Cuadrado lumbar', pattern: 'carga', unilateral: true, unit: 'secs', runner: true },

  // PLIOMETRÍA (tipo pliometria: conservan su músculo; no entran en rutinas automáticas)
  { id: 'pli_01', name: 'Pogos (saltos de tobillo)', muscle: 'Gemelos', group: 'Tobillo / Gemelos', level: 'B', equip: 'Sin equipamiento', alt: 'Skipping', secondary: 'Tobillo', pattern: 'salto', unilateral: false, unit: 'secs', tipo: 'pliometria', runner: true },
  { id: 'pli_02', name: 'Saltos en sentadilla', muscle: 'Cuádriceps', group: 'Cuádriceps', level: 'B', equip: 'Sin equipamiento', alt: 'Saltos al cajón', secondary: 'Glúteos', pattern: 'salto', unilateral: false, unit: 'reps', tipo: 'pliometria', runner: true },
  { id: 'pli_03', name: 'Saltos al cajón', muscle: 'Cuádriceps', group: 'Cuádriceps', level: 'B', equip: 'Cajón', alt: 'Saltos en sentadilla', secondary: 'Glúteos', pattern: 'salto', unilateral: false, unit: 'reps', tipo: 'pliometria', runner: true },
  { id: 'pli_04', name: 'Skater (salto lateral a una pierna)', muscle: 'Glúteos', group: 'Glúteo medio', level: 'B', equip: 'Sin equipamiento', alt: 'Bounds (zancadas saltadas largas)', secondary: 'Abductores', pattern: 'salto', unilateral: true, unit: 'reps', tipo: 'pliometria', runner: true },
  { id: 'pli_05', name: 'Zancadas con salto', muscle: 'Cuádriceps', group: 'Cuádriceps', level: 'B', equip: 'Sin equipamiento', alt: 'Saltos en sentadilla', secondary: 'Glúteos', pattern: 'salto', unilateral: true, unit: 'reps', tipo: 'pliometria', runner: true },
  { id: 'pli_06', name: 'Bounds (zancadas saltadas largas)', muscle: 'Glúteos', group: 'Glúteo mayor', level: 'B', equip: 'Sin equipamiento', alt: 'Skater (salto lateral a una pierna)', secondary: 'Isquios', pattern: 'salto', unilateral: false, unit: 'reps', tipo: 'pliometria', runner: true },
  { id: 'pli_07', name: 'Skipping', muscle: 'Gemelos', group: 'Tobillo / Gemelos', level: 'B', equip: 'Sin equipamiento', alt: 'Pogos (saltos de tobillo)', secondary: 'Flexores de cadera', pattern: 'salto', unilateral: false, unit: 'secs', tipo: 'pliometria', runner: true },

  // MOVILIDAD (tipo movilidad: el músculo "Movilidad" no cuenta como entrenado; no entran en rutinas automáticas)
  { id: 'mov_01', name: '90/90 de cadera (por lado)', muscle: 'Movilidad', group: 'Cadera', level: 'C', equip: 'Sin equipamiento', alt: 'Paloma (por lado)', secondary: 'Glúteos', pattern: 'movilidad', unilateral: true, unit: 'secs', tipo: 'movilidad' },
  { id: 'mov_02', name: 'Estiramiento de flexor de cadera en rodilla (por lado)', muscle: 'Movilidad', group: 'Flexores de cadera', level: 'C', equip: 'Sin equipamiento', alt: 'Estiramiento de cuádriceps de pie (por lado)', secondary: 'Cuádriceps', pattern: 'movilidad', unilateral: true, unit: 'secs', tipo: 'movilidad' },
  { id: 'mov_03', name: 'Movilidad de tobillo en pared (por lado)', muscle: 'Movilidad', group: 'Tobillo', level: 'C', equip: 'Sin equipamiento', alt: 'Estiramiento de gemelo y sóleo en pared (por lado)', secondary: 'Gemelos', pattern: 'movilidad', unilateral: true, unit: 'secs', tipo: 'movilidad' },
  { id: 'mov_04', name: 'Rotación torácica en cuadrupedia (por lado)', muscle: 'Movilidad', group: 'Columna torácica', level: 'C', equip: 'Sin equipamiento', alt: 'Gato-vaca', secondary: 'Espalda', pattern: 'movilidad', unilateral: true, unit: 'secs', tipo: 'movilidad' },
  { id: 'mov_05', name: 'Gato-vaca', muscle: 'Movilidad', group: 'Columna', level: 'C', equip: 'Sin equipamiento', alt: 'Rotación torácica en cuadrupedia (por lado)', secondary: 'Core', pattern: 'movilidad', unilateral: false, unit: 'secs', tipo: 'movilidad' },
  { id: 'mov_06', name: 'Paloma (por lado)', muscle: 'Movilidad', group: 'Cadera', level: 'C', equip: 'Sin equipamiento', alt: '90/90 de cadera (por lado)', secondary: 'Glúteos', pattern: 'movilidad', unilateral: true, unit: 'secs', tipo: 'movilidad' },
  { id: 'mov_07', name: 'Estiramiento de isquios (por lado)', muscle: 'Movilidad', group: 'Isquios', level: 'C', equip: 'Sin equipamiento', alt: 'Paloma (por lado)', secondary: 'Gemelos', pattern: 'movilidad', unilateral: true, unit: 'secs', tipo: 'movilidad' },
  { id: 'mov_08', name: 'Estiramiento de cuádriceps de pie (por lado)', muscle: 'Movilidad', group: 'Cuádriceps', level: 'C', equip: 'Sin equipamiento', alt: 'Estiramiento de flexor de cadera en rodilla (por lado)', secondary: 'Flexores de cadera', pattern: 'movilidad', unilateral: true, unit: 'secs', tipo: 'movilidad' },
  { id: 'mov_09', name: 'Estiramiento de gemelo y sóleo en pared (por lado)', muscle: 'Movilidad', group: 'Gemelos / Sóleo', level: 'C', equip: 'Sin equipamiento', alt: 'Movilidad de tobillo en pared (por lado)', secondary: 'Tobillo', pattern: 'movilidad', unilateral: true, unit: 'secs', tipo: 'movilidad' },
  { id: 'mov_10', name: 'Apertura de pecho en pared (por lado)', muscle: 'Movilidad', group: 'Pecho / Hombro', level: 'C', equip: 'Sin equipamiento', alt: 'Estiramiento de hombro cruzado (por lado)', secondary: 'Hombros', pattern: 'movilidad', unilateral: true, unit: 'secs', tipo: 'movilidad' },
  { id: 'mov_11', name: 'Estiramiento de hombro cruzado (por lado)', muscle: 'Movilidad', group: 'Hombro posterior', level: 'C', equip: 'Sin equipamiento', alt: 'Apertura de pecho en pared (por lado)', secondary: 'Espalda', pattern: 'movilidad', unilateral: true, unit: 'secs', tipo: 'movilidad' },
]

export const exercises = CATALOG.map(e => ({ tipo: 'fuerza', runner: false, ...e }))


// ─── Alias de ejercicios fusionados ──────────────────────────────────────────────────────────────────────
// Ejercicios duplicados que se fusionaron en uno solo (noviembre 2026). El historial guardado en Firestore NO
// se modifica: conserva el id viejo y se traduce al id canónico AL LEER (src/utils/exerciseAliases.js).
// Para fusionar otro duplicado: borrar su entrada de `exercises`, mejorar la que queda y sumar acá
// `id_viejo: 'id_que_queda'`. Ver LOGICA_TECNICA.md (sección "Alias de ejercicios").
export const EXERCISE_ALIASES = {
  glut_11: 'glut_02',
  glut_12: 'glut_05',
  hom_07: 'hom_03',
  bic_05: 'bic_02',
  isq_07: 'isq_06',
  hom_04: 'esp_07',
}

// Id canónico de un ejercicio (el mismo id si no tiene alias). Tolera null/undefined/ids que no son string.
export function canonicalExerciseId(id) {
  return Object.prototype.hasOwnProperty.call(EXERCISE_ALIASES, id) ? EXERCISE_ALIASES[id] : id
}

// ─── Nombres anteriores ──────────────────────────────────────────────────────────────────────────────────
// Ejercicios renombrados (mismo id): su nombre viejo sigue sirviendo para reconocerlos en el historial, en las
// alternativas (`alt` guarda nombres) y en las búsquedas. El catálogo y Firestore no se reescriben.
export const EXERCISE_NOMBRES_ANTERIORES = {
  isq_01: ['Peso Muerto'],
  isq_03: ['Sentadilla punta pies elevados'],
  cua_06: ['Sentadilla talones elevados'],
  glut_reverse_frog: ['Reverse Frog'],
  glut_abd_pausa: ['Abducción con pausa'],
  tri_04: ['Tríceps banda elástica'],
  abs_02: ['Plancha con flexión'],
  abd_02: ['Abducción piernas tobilleras'],
  glut_patada_lateral: ['Patada lateral con tobillera'],
  abi_04: ['Scissors Abs'],
}

const anteriores = (id) => (Object.prototype.hasOwnProperty.call(EXERCISE_NOMBRES_ANTERIORES, id) ? EXERCISE_NOMBRES_ANTERIORES[id] : [])

// Nombre actual y anteriores de un ejercicio ({ id | exerciseId, name }).
export const nombresDeEjercicio = (ex) => [ex?.name, ...anteriores(ex?.exerciseId ?? ex?.id)].filter(Boolean)

// Map nombre → ejercicio. Un nombre actual siempre gana sobre uno anterior; entre iguales, el primero de la lista.
export function indicePorNombre(lista, normalizar = (s) => s) {
  const idx = new Map()
  const agregar = (nombre, e) => { const n = normalizar(nombre); if (!idx.has(n)) idx.set(n, e) }
  lista.forEach(e => agregar(e.name, e))
  lista.forEach(e => anteriores(e.id).forEach(n => agregar(n, e)))
  return idx
}

// Nombre actual de un ejercicio a partir de uno guardado (el mismo texto si no fue renombrado).
const ACTUAL_POR_ANTERIOR = new Map(exercises.flatMap(e => anteriores(e.id).map(n => [n, e.name])))
export const nombreActual = (nombre) => ACTUAL_POR_ANTERIOR.get(nombre) ?? nombre

// Buscadores: ¿el texto está en el nombre actual o en uno anterior?
export function coincideNombre(ex, texto, normalizar = (s) => String(s ?? '').toLowerCase()) {
  const q = normalizar(texto)
  return nombresDeEjercicio(ex).some(n => normalizar(n).includes(q))
}
