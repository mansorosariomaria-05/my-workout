Última actualización: 2026-12-18 · commit 9b6d454

# Contexto técnico — My Workout

Describe la app tal como está en el código, para que cualquier instancia de Claude Code pueda retomar el trabajo sin explicaciones adicionales. Reglas, fórmulas y umbrales en detalle: `LOGICA_TECNICA.md`. Lo que **no** existe está en "Pendiente / no implementado", al final.

---

## Qué hace la app

PWA móvil de registro de entrenamientos personales (React 18 + Vite 5 + Tailwind + Firebase 10: Auth con Google y Firestore con caché persistente; hosting en Firebase, proyecto `my-workout-ro`). El usuario puede:
- Registrar sesiones de **Fuerza** (ejercicios, series, reps/segundos, peso), **Cardio** y **Clase**.
- Ver sugerencias de **progresión de carga** por ejercicio (doble progresión).
- Ver en el Inicio qué toca **hoy** según el plan semanal (tarjeta "Hoy"), la semana y el progreso de sesiones.
- Responder el **cuestionario del plan** (6 preguntas: objetivo, cuántos días por semana, qué hacer cada día, duración de la sesión, parte del cuerpo prioritaria y qué evitar). Al guardar se genera el plan semanal con el motor de focos. (El plan de carrera se eliminó el 17/12, reemplazado por el plan semanal.)
- Consultar su **historial** (calendario mensual + lista de sesiones) y su **progreso** (una pantalla con scroll + detalle de running).
- Usar una **biblioteca de ejercicios** (110: 92 de fuerza, 7 de pliometría y 11 de movilidad), **5 rutinas pre-armadas**, un **generador de rutinas**, rutinas propias y ejercicios propios.

---

## Arquitectura de archivos

```
src/
  App.jsx                      # Raíz: routing, providers, splash
  main.jsx · firebase.js · index.css
  assets/logo-full.png         # (assets/valencia-portada.jpg existe pero nadie la importa)

  pages/                       # Wrappers finos de cada ruta
    Inicio.jsx                 # Home: Hoy, tira de la semana, anillo + racha, frase, último entrenamiento, avisos y modales
    Registro.jsx               # WorkoutWizard (lee location.state)
    PlanCuestionario.jsx       # /plan/cuestionario (sin barra inferior): carga, borrador y guardado de las respuestas (rehace la semana desde hoy)
    MiSemana.jsx               # /plan: "Mi semana" (7 días, hechos, rutina del día, Empezar / Versión corta, Cambiar este día)
    Rutinas.jsx                # → components/rutinas/RutinasPage.jsx
    Historial.jsx              # → components/historial/HistorialPage.jsx
    Progreso.jsx               # → components/progreso/ProgresoPage.jsx
    ProgresoRunning.jsx        # → components/progreso/RunningPage.jsx

  components/
    registro/
      WorkoutWizard.jsx        # 3 pasos: tipo → detalle → sensación → guardar
      FuerzaFlow.jsx           # Sesión de fuerza (modos, ExerciseCard, InlineRestTimer, generador inline, ✨ Sugerencia)
      CardioFlow.jsx           # Actividad, tiempo h:m:s, distancia; ritmo o velocidad calculados
      ClaseFlow.jsx            # Tipo de clase y duración opcional
      FatigueInput.jsx         # Cansancio general 1-10, opcional (cardio y clase; en fuerza, RpeInput)
      RpeInput.jsx             # Esfuerzo de la sesión 1-10 (cardio y clase), opcional
      WorkoutSummary.jsx       # Pantalla de celebración post-guardado (se cierra sola a los 8 s)
    rutinas/
      RutinasPage.jsx          # Tabs: Pre-armadas · Biblioteca · Generador
      PreArmadasTab.jsx        # Rutinas builtin + propias
      BibliotecaTab.jsx        # Catálogo con historial por ejercicio
      GeneradorTab.jsx         # Generador por patrón (routineGenerator.js)
    inicio/
      HeroPortada.jsx          # Saludo con fondo degradado (120 px); ícono a Configuración
      HoyCard.jsx              # Tarjeta "Hoy" (estado de estadoHoy)
      PlanSemanal.jsx          # "Plan semanal": tira, ✏️ (Solo esta semana / Todas las semanas), semana desplegada y tarjeta del día
      DiaDetalle.jsx           # WorkoutDetailBlock (detalle de un entrenamiento) y entrenamientosDelDia
      AnilloSemana.jsx         # Anillo "Esta semana" + tarjeta de racha
    progreso/                  # Ver "Pantalla Progreso"
      ProgresoPage, ProgressUI, NumbersGrid, ConstanciaSection, ConstanciaChart, EvolutionCards,
      SinceStart, PeriodResume, RecentSessions, StrengthCard, ExerciseProgress,
      BodyBlock, FatigueChart, StreakSection, StreakHistory, WeeklyStreakCard,
      RunningPage, RunningCharts, KmBarsChart, PeriodSelector
    historial/
      HistorialPage.jsx · MonthCalendar.jsx · SessionList.jsx
    icons/WorkoutIcons.jsx     # Íconos por tipo de workout (WorkoutIcon)
    ui/
      Button.jsx · Card.jsx · FlipCard.jsx · Modal.jsx     # (no existe RestTimer.jsx)
      DateInput.jsx            # Fecha que se ve bien en iOS: vacía con texto guía, abre hace 30 años
    layout/
      Layout.jsx               # Shell: <main> con pb-24 + BottomNav
      BottomNav.jsx            # Inicio · Biblioteca · [+] · Historial · Progreso
    auth/AuthScreen.jsx        # Login con Google
    onboarding/
      Onboarding.jsx           # 5 pasos de datos básicos
      BasicDataWizard.jsx      # Asistente de un paso por campo (onboarding y datos faltantes)
      MissingDataScreen.jsx    # Pide solo los datos básicos que faltan
    configuracion/ConfigPage.jsx
    plan/PlanWizard.jsx        # Cuestionario "Generar plan": una pregunta por pantalla + revisión
    SplashScreen.jsx

  context/
    AuthContext.jsx            # user, profile, settings, profileStatus, updateProfile, completeOnboarding, updateSettings
    WorkoutsContext.jsx        # Historial COMPLETO compartido: una carga, caché local, sync de borradores
    WorkoutDraftContext.jsx    # Entrenamiento en curso (localStorage + respaldo en Firestore)

  hooks/
    useWorkouts.js             # Lee WorkoutsContext y expone derivados (últimas sesiones, PR, pesos aprendidos…)
    useStreak.js               # computeStreak memoizado (Inicio y Progreso)
    useDeload.js               # { isActive, shouldSuggestDeload }
    useExercises.js            # exercises.js + ejercicios propios
    useOnlineStatus.js
    usePlan.js                 # data/plan con caché local (plan_cache_{uid}); publicarPlan avisa a todas las pantallas
    useSemanaPlan.js           # Armado automático de la semana del plan (en Layout) y lista never (useNeverIds)

  services/
    db.js                      # Todas las operaciones Firestore
    auth.js                    # Google sign-in
    planSync.js                # Respuestas del cuestionario y semanas del plan: armado automático, rehacer desde hoy, editar un día

  data/
    exercises.js               # 110 ejercicios, MUSCLE_GROUPS, STRENGTH_MUSCLE_GROUPS, EXERCISE_ALIASES, canonicalExerciseId, EXERCISE_NOMBRES_ANTERIORES
    exerciseMetadata.js        # Clasificación anatómica por id (Fases 2 y 2b). Desde la Fase 3 la usan el auditor, los focos, el filtro de espalda y el nombre de las sesiones
    exerciseSources.js         # Fuentes de esa clasificación
    routines.js                # 5 rutinas pre-armadas
    frases.js                  # FRASES_PRE / FRASES_POST
    clases.js                  # CLASES (registro de clase y actividades fijas del plan)

  utils/
    progression.js             # REP_RANGES, getProgressionAdvice (aproximación, escalera, doble progresión, freno por esfuerzo), opciones + peso / + reps, Epley, bono por salto
    listosParaSubir.js         # Ejercicios de la semana del plan con "+ peso" disponible (Mi semana, tarjeta Hoy)
    weights.js                 # STANDARD_WEIGHTS, getNextWeight, floorWeight, applyDeloadMultiplier
    progressSet.js             # Serie de progreso (serie verde), precarga tal cual, "+ Serie", limpieza al guardar
    routineGenerator.js        # generateRoutine / generateRoutineDetailed / routineNotices, MUSCLE_BLOCKS
    returnRoutine.js           # Baja automática de pesos después de un parate (15+ días sin fuerza)
    reentry.js                 # Modo regreso por ejercicio (parate 14+ días)
    inactivity.js              # getInactivityInfo(profile)
    streak.js                  # REAL_WORKOUT_TYPES, computeStreak
    streakView.js              # listStreaks, mensajes, getCutNotice
    homeNotices.js             # Cola de avisos de Inicio
    prUtils.js                 # detectPRs / detectImprovements (resumen post-guardado, historial)
    weekRotation.js            # weekNumber / pickForWeek: rotación semanal determinista (sin uso aún; para el plan semanal)
    progressStats.js           # Récords, cansancio (getFatigueStatus), objetivo semanal, semanas 3+
    progressView.js · progressOverview.js · viewPeriod.js · delta.js · strengthProgress.js
    running.js                 # Running: carreras válidas, ritmo, récords, conclusión
    historyView.js             # Lista de sesiones, agrupación por mes, marca de PR
    cardio.js                  # Tiempo/ritmo/velocidad de cardio
    exerciseModel.js           # clasificarEjercicio, alternativasDe (sin conectar) y gruposDeEjercicio: grupos directos y secundarios de cada ejercicio
    exerciseAliases.js         # Traducción de ids viejos a canónicos al leer
    exerciseUnit.js            # getExerciseUnit: 'reps' | 'secs'
    sessionDuration.js         # Duración real de la sesión de fuerza
    optionalFields.js          # Fatiga / duración sin cargar → null
    superseries.js             # Pares del registro de fuerza (armarGrupos por posición; armarGruposPlan con los pares de la rutina del plan) y descanso entre series (descansoPorDefecto)
    planAnswers.js             # Cuestionario del plan: opciones, validaciones, semana sugerida, conversión v1, sync con el perfil, borrador
    weekPlan/propuesta.js      # REPARTO y propuestaSemana: semana sugerida según objetivo y cantidad de días (1 a 7)
    weekPlan/musculos.js       # Modelo muscular: ZONAS, mayores/menores, abajo/arriba, patrón de piernas, tracción/empuje, resumen de una sesión con series directas y exposición
    weekPlan/auditor.js        # auditarSemana: reglas del entrenador (duras H1–H8, blandas S1–S6, con gravedad, ejercicios y sugerencia) sobre una semana planificada y hecha. Solo informa; lo usan asignarFocos y elegirEjerciciosSemana
    weekPlan/focos.js          # Focos de la semana (A, B, C, D, S1, S2, FA, FAP, FB y las versiones sin espalda AN, BN, BP, BL, CN) y asignarFocos: qué trabaja cada día de gimnasio, sin violaciones duras
    weekPlan/ejerciciosFoco.js # elegirEjerciciosFoco / elegirEjerciciosSemana: ejercicios de cada foco (huecos, minutos, tracción ≥ empuje, pares) fijos por bloque de 6 semanas (contado desde plan.inicio), auditados. Lo usa construirSemana (básica y con máquinas)
    weekPlan/semana.js         # armarSemana: la semana del plan (días, fechas y tipos) desde las respuestas
    weekPlan/semanasPlan.js    # Semanas guardadas (lógica pura): construirSemana (focos + ejercicios del bloque), rehacer desde hoy, ediciones, hechos, versión corta, interruptor Con máquinas, etiqueta del foco
    weekPlan/rutinas.js        # Bloque de 6 semanas y estancamiento de los principales (sinMejora)
    correr/                    # Reglas de running conservadas para el plan semanal: regla del 10 %, ritmos, textos (ver "Reglas de running conservadas")
    workoutSave.js · draftQueue.js · draftResolution.js · workoutCache.js · withTimeout.js
    workoutOrder.js            # compareWorkoutsDesc: fecha y, a igual fecha, momento de creación
    profileLoad.js             # Estados de carga del perfil + screenFor
    basicProfile.js            # Datos básicos: calcAge, validaciones por campo, missingBasicFields
    sessionName.js             # nombreSesion: nombre de un entrenamiento de fuerza por sus músculos
    workoutTypes.js            # TYPE_COLORS y etiquetas por tipo
    dates.js · weeks.js · format.js · genero.js
scripts/
  generar-biblioteca.mjs       # Informes de la biblioteca (node scripts/generar-biblioteca.mjs)
docs/biblioteca/
  INVENTARIO.md                # Ficha por ejercicio, inconsistencias y pendientes (generado)
  REFERENCIAS.md               # Fuentes por ejercicio (generado)
```

---

## Firestore — estructura de datos

```
users/{uid}/
  data/profile           → perfil (ver tabla de campos)
  data/settings          → { deloadActive, deloadsCompleted, restTimerSeconds, coverUrl }
  data/plan              → { version: 2, respuestas, actualizadoEl, inicio, bloque, semanas } (cuestionario y Mi semana)
                           (documentos v1: respuestas viejas que se convierten al leer; + estado, motorVersion,
                           generadoEl, factibilidad, semanas del plan de carrera: sin uso)
  data/achievements      → SIN USO desde 2026-12-14 (logros eliminados). Los datos quedan; nadie los lee ni escribe
  data/favorites         → { ids: [...] }   (sin UI: nadie lo lee ni escribe hoy)
  data/never             → { ids: [...] }   ("Ejercicios que no hacés" del cuestionario del plan)
  data/workoutInProgress → entrenamiento en curso (respaldo del localStorage)
  workouts/{id}          → entrenamientos (ID generado en el cliente + setDoc)
  customRoutines/{id}    → rutinas propias (orderBy createdAt desc)
  customExercises/{id}   → ejercicios propios
  intentions/*, tabataRecords/*, tabataSettings/*  → LEGACY: ningún código los lee ni escribe; no se borraron
```

### Workout de Fuerza
```js
{
  type: 'fuerza', date: 'YYYY-MM-DD',
  fatigue: 7 | null, notes: '', deload: false,
  muscleGroups: ['Glúteos', ...],          // músculos de los ejercicios cargados
  durationSeconds: 3120 | null,            // campo "Duración (min)" del paso de guardado
  regreso: true, regresoPct: 15,           // solo en sesiones viejas de la "Rutina de regreso" (eliminada el 17/12)
  exercises: [{
    exerciseId, name, muscle, originalMuscle,
    originalExerciseId,                    // solo si está la alternativa activa
    unit: 'reps' | 'secs',                 // los segundos se guardan en sets[].reps
    sets: [{ reps, weight, isExtra? }]     // isExtra solo en sesiones viejas: ya no se escribe
  }],
  cinta: null | { tipo, min, kmh, inclinacion },  // toggle "Cinta" al final de la sesión de fuerza
  createdAt
}
```

### Workout de Cardio
```js
{ type: 'cardio', date, fatigue, notes, deload, muscleGroups: [],
  activity,              // Running | Caminata | Rollers | Trekking | Bici | Tenis | texto libre ("otra")
  durationSeconds,       // fuente de verdad del tiempo
  tiempo,                // minutos redondeados (compatibilidad)
  distancia,             // km o null
  paceSecondsPerKm,      // derivado
  ritmo,                 // 'm:ss' derivado; null si el ritmo supera 3600 s/km
  runType,               // solo Running: 'suave' | 'larga' | 'regenerativo' | 'tempo' | 'intervalos' | 'ritmo_carrera' | 'competencia' | null
  rpe,                   // esfuerzo de la sesión 1-10 | null
  createdAt }
```
Los cardios viejos sin `durationSeconds`/`paceSecondsPerKm` se leen con `getEffectiveDurationSeconds` / `getEffectivePaceSecondsPerKm` (`utils/cardio.js`). Para Bici se muestra velocidad (km/h) en vez de ritmo.

**Tipo de salida (`runType`)**: opcional, solo si `activity === 'Running'`. Etiquetas: Rodaje suave, Salida larga, Regenerativo, Tempo / umbral, Intervalos, Ritmo de carrera, Carrera / competencia. En otra actividad no se muestra y se guarda `null`.

**Esfuerzo de la sesión (`rpe`)**: opcional, 1-10 o `null`, en fuerza, cardio y clase. En fuerza reemplaza al "Cansancio general" desde el 2026-12-18 (mismo `RpeInput` y textos que cardio, en el paso final); cardio y clase siguen pidiendo también el cansancio general. Guía: 1-2 Muy fácil · 3-4 Fácil (frases completas) · 5-7 Moderado a exigente (frases cortas) · 8-9 Muy duro (palabras sueltas) · 10 Máximo. Es distinto de `fatigue` ("Cansancio general", cómo llegaste, se pide en el paso final): `rpe` mide lo exigente que fue la sesión y se pide en el paso de detalle. Donde se calcula algo con el esfuerzo (estado de descarga, promedios de Progreso, resumen semanal, freno de la progresión) se usa `rpe` y, si no hay, `fatigue` (`readEsfuerzo` / `esfuerzoDe`): los entrenamientos de fuerza viejos, con `fatigue`, se siguen leyendo. Los workouts viejos no tienen `runType` ni `rpe`: se leen como `null` (`readRunType`, `readRpe`), sin migración.

### Workout de Clase
```js
{ type: 'clase', date, fatigue, notes, deload, muscleGroups: [],
  clase,     // Strong | HIIT | Funcional | Hyrox | Crossfit | texto libre ("otra")
  duracion,  // minutos o null
  rpe,       // esfuerzo de la sesión 1-10 | null
  createdAt }
```

Fatiga y duraciones son opcionales: sin cargar se guardan `null` y ningún cálculo las cuenta como 0. Workouts anteriores al 30-11-2026 pueden tener `fatigue: 5` / `duracion: 60` puestos por defecto; no se distinguen ni se migraron. `type: 'tabata'` existe solo en datos históricos (la app ya no los crea) y se sigue leyendo como entrenamiento real.

---

## Perfil — onboarding, campos y quién los lee

**Onboarding** (`components/onboarding/Onboarding.jsx` → `BasicDataWizard.jsx`, 5 pasos). Al final, `completeOnboarding` guarda los 5 campos más `onboardingDone: true`; no pisa un perfil que ya esté completo. Validación en `utils/basicProfile.js`:

| # | Pregunta | Campo | Valores / validación | Quién lo lee |
|---|---|---|---|---|
| 1 | ¿Cómo te llamás? | `name` | texto obligatorio, se guarda sin espacios sobrantes | Saludos (HeroPortada, ProgresoPage), "Mis datos" |
| 2 | Sexo | `genero` | `'femenino'` \| `'masculino'` | Saludos y `textoGenero` (`genero.js`), "Mis datos" |
| 3 | ¿Cuál es tu fecha de nacimiento? | `fechaNacimiento` | `'YYYY-MM-DD'` local; edad entre 13 y 100 años | "Mis datos" (muestra la edad con `calcAge`) |
| 4 | ¿Cuánto pesás? | `pesoKg` | número de 30 a 250, hasta 1 decimal (acepta coma) | "Mis datos" |
| 5 | ¿Cuánto medís? | `alturaCm` | entero de 120 a 230 | "Mis datos" |

`fechaNacimiento`, `pesoKg` y `alturaCm` todavía no los usa ningún cálculo (quedan para el plan).

**Pantalla de datos faltantes** (`MissingDataScreen.jsx`, decidida en `App.jsx` después de `screenFor`, sin tocarlo):
- Aparece si la pantalla es `app` (perfil `ready` con `onboardingDone`) y `missingBasicFields(profile)` no está vacío.
- Cuenta como faltante un campo ausente o inválido; `genero: 'otro'` cuenta como faltante.
- Usa el mismo asistente, con solo esas preguntas y la intro "Nos faltan algunos datos…", y guarda con `updateProfile`.
- Con los 5 datos completos no vuelve. La carga del perfil, el timeout y el arranque offline no cambian.

**Campos que el onboarding ya no pide** (los usuarios nuevos no los tienen; cada lector usa un valor por defecto):

| Campo | Quién lo lee | Sin el campo |
|---|---|---|
| `objetivo` | Nadie desde el 17/12: el descanso entre series depende del ejercicio (`utils/superseries.js`) | — |
| `nivel` | Solo la baja automática de pesos (`returnRoutine.js`: +5 % si empieza con "principiante") | sin el +5 % |
| `diasSemana` | Anillo de Inicio sin plan, objetivo semanal de Progreso | 3 |
| `lesiones` / `lesionesYes` | Nadie: quedan en perfiles viejos; ya nada los escribe | — |

El **cuestionario del plan** escribe al guardar (ver "Cuestionario del plan") `diasSemana` (días que no son Descanso ni Extra) y `objetivo`. Desde el 17-12-2026 ya no escribe `nivel`, `lesiones` ni `lesionesYes` (quedan los valores viejos). Configuración no los edita. Quien todavía no respondió el cuestionario sigue con los valores de la tabla (o los que eligió antes en "Mi perfil").

**Campos sin uso** (quedan en Firestore de perfiles viejos; la app no los lee ni los escribe): `objectives`, `tiposPreferidos`, `sesionesFuerzaObjetivo`, `equipamiento`, `pausa`. (No confundir `profile.tipoRutina` con `respuestas.tipoRutina` del cuestionario del plan.) `tipoRutina` solo lo lee `getTrainedMusclesRecovery` (useWorkouts), que nadie llama.

**Otros campos**:

| Campo | Quién lo lee |
|---|---|
| `onboardingDone` | `screenFor` |
| `inactividad` | Inicio (aviso), `reentry.js`, `returnRoutine.js` |
| `ultimoCorteVisto` | Aviso de racha cortada |
| `semanasJustificadas` | `computeStreak` (solo lectura, legacy) |

**Configuración** (`ConfigPage.jsx`):
- **Mis datos** (arriba): nombre, sexo, fecha de nacimiento (con la edad calculada), peso y altura. Usa las mismas validaciones que el onboarding y guarda solo esos 5 campos.
- **Plan**: botón "Editar mi plan", que abre el cuestionario. La sección "Mi perfil" (objetivo, nivel, días por semana y lesiones) ya no existe.
- Ya no edita objectives, tipos preferidos, sesiones de fuerza, tipo de rutina ni equipamiento.
- Además: semana de descarga; segundos de descanso (`settings.restTimerSeconds`, que hoy nadie usa para el timer); exportar/importar JSON; cerrar sesión.

**Settings**: `deloadActive`, `deloadsCompleted` (legacy: ya no se incrementa ni se lee), `restTimerSeconds` (default 90), `coverUrl` (sin uso).

---

## Cuestionario del plan ("Generar plan")

Ruta `/plan/cuestionario` (`pages/PlanCuestionario.jsx` → `components/plan/PlanWizard.jsx`), fuera de `Layout` (sin barra inferior). Se abre desde la tarjeta del Inicio ("Empezar" / "Editar respuestas") y desde Configuración → "Editar mi plan"; al terminar o salir vuelve a donde estaba. Al guardar se guardan las respuestas (`guardarRespuestas`, `services/planSync.js`) y se sincronizan campos del perfil. Además, la semana actual del plan se rehace desde hoy (ver "Mi semana").

- Una pregunta por pantalla, con el diseño, la barra de progreso y el botón volver de `BasicDataWizard`. "Salir" deja el borrador. Sin términos técnicos.
- Al final, "Revisá tus respuestas": todo resumido, con "Editar" en cada una. Recién ahí se guarda.
- Arranca con las respuestas guardadas (las v1 convertidas). Si hay un borrador (`plan_draft_{uid}`, se escribe desde el primer cambio), ofrece "Continuar" o "Empezar de nuevo".
- **6 preguntas** (`respuestas.*`, detalle en `LOGICA_TECNICA.md` sección 25):
  1. `objetivo` — "¿Qué querés lograr?": Perder grasa (`grasa`) · Ganar fuerza sin dejar el cardio (`fuerza`) · Ganar músculo (`musculo`) · Correr más / tener más aire (`resistencia`) · Estar saludable (`salud`).
  2. `dias` — "¿Cuántos días por semana podés entrenar?" (ayuda: "Cuentan gimnasio, running y clases"): 1 a 7. Por defecto, los días de la semana guardada que no son Descanso ni Extra; si no hay, 4. Con el objetivo, decide la semana sugerida (tabla de reparto en `LOGICA_TECNICA.md` sección 25).
  3. `semana` — "¿Qué querés hacer cada día?": para cada día de lun a dom, Gimnasio · Running · Running largo · Clase · Extra · Descanso. Clase pide el tipo (`CLASES` de `data/clases.js` u "Otra" con texto) → `clases: { mie: 'Strong' }`. Gimnasio tiene el toggle "+ Caminata" → `caminata: { lun: true }`. Arranca con la **semana sugerida** (`propuestaSemana`, `utils/weekPlan/propuesta.js`); si se cambia el objetivo o la cantidad de días y la semana no se tocó, se vuelve a sugerir; si se tocó, se mantiene y aparece "Usar la semana sugerida". Hace falta al menos un día que no sea Descanso. Aviso que no bloquea con exactamente 2 días de Gimnasio seguidos (también Dom → Lun): "Tus piernas descansan mejor con un día en el medio".
  4. `minutos` — "¿Cuánto dura tu sesión de gimnasio?": 30 · 45 · 60 · 75 · 90.
  5. `prioridades` — "¿Querés enfocarte en alguna parte del cuerpo?": Glúteos · Piernas · Espalda · Pecho · Hombros · Brazos · Abdomen (hasta 2) o "Todo el cuerpo por igual" (excluyente) → `['gluteos', 'piernas']` o `[]` (claves de `ZONAS`, `utils/weekPlan/musculos.js`: Glúteos = Glúteos + Abductores; Piernas = Cuádriceps + Isquios + Aductores + Gemelos; Brazos = Bíceps + Tríceps; Abdomen = Abdominales + Core & Estabilidad). Sin responder, `[]`. Se dice "parte del cuerpo" y no "zona" porque "zona" es un término prohibido en pantalla. Por ahora las rutinas no lo usan.
  6. `evitar` — "¿Algo que quieras evitar?" (opcional): toggle "Peso en la espalda baja" (`evitar.espalda`, saca los ejercicios con `cargaLumbar`) y "Ejercicios que no hacés": buscador sobre los ejercicios de fuerza de la biblioteca que agrega o quita de `data/never` (`getNeverList` / `toggleNever`, se guarda al tocar), con chips con ✕.
- **Sin pregunta de equipamiento**: las rutinas del plan se van a armar siempre con "Solo básico".
- **Revisión**: muestra también "N días por semana" y las partes del cuerpo elegidas (o "Todo el cuerpo por igual").
- **Datos**: `data/plan` = `{ version: 2, respuestas: { objetivo, dias, semana, clases, caminata, minutos, prioridades, evitar: { espalda } }, bloque, semanas }`. Las respuestas guardadas antes del 18-12-2026 no tienen `dias` ni `prioridades`: se completan al leer (días de la semana guardada y `[]`). Los ejercicios evitados quedan en `data/never`. `bloque` y `semanas` son de "Mi semana" (abajo).

### Mi semana (`/plan`)

- **Datos**: `semanas` = `{ [lunes]: { dias (armarSemana), rutinas: { [dia]: { foco, principal, nombre, ids, series, huecos, principales, pares, corta, maquinas: { ids, series, huecos, pares } } }, ediciones: { [dia]: tipo }, origen, reglas: 4, aviso } }`, solo las últimas 8; `bloque` = ejercicios de cada foco en el bloque de 6 semanas (`{ numero, inicio, ejercicios, anterior }`). Las rutinas viejas (con `plantilla`) y el bloque viejo (principales por plantilla) se siguen leyendo; el bloque viejo se convierte reusando sus principales si encajan en un foco. Se escriben con `savePlanSemanas` (`mergeFields`: nunca tocan las respuestas).
- **Revisión de semanas v4**. Solo se revisan las pendientes de la semana actual. Inicio y Mi semana ocultan las propuestas incompatibles sin escribir datos. "Actualizar rutinas pendientes" está en Mi semana siempre que quede gimnasio sin entrenar (hoy incluido, si no hay fuerza registrada hoy): regenera desde hoy conservando las ediciones semanales y lo entrenado. No se replanifica al registrar.
- **Fase 3, modelo muscular y recuperación (cerrada, 18/12/2026)**. Espalda nunca 3 días seguidos, focos sin espalda, conteo en series directas y exposición, prioridades que ya no dejan semanas sin plan. Se mide con `node scripts/simular-semanas.mjs` (fotos en `scripts/fotos/`). Detalle: LOGICA_TECNICA.md, sección 36; especificación: `docs/ESPECIFICACION_MOTOR.md` v1.1.
- **Duración adaptada**. Si el motor recurre a 30 minutos, guarda minutosSolicitados y minutosGenerados en cada rutina afectada. Inicio, Hoy, Mi semana y el registro muestran la reducción. Se conserva la preferencia del cuestionario y el interruptor de versión corta sigue siendo independiente.
- **Fase 1, validación final**. Antes de guardar, se auditan las sesiones nuevas con las series prescritas y todas las combinaciones alcanzables de corta y máquinas. Si falla el armado se intenta una selección común básica y luego una sesión más corta. Sin solución, se muestra “Planificación no disponible” con una explicación. Las restricciones se mantienen. Ver LOGICA_TECNICA.md, sección 34.
- **Descanso sugerido**. El día conserva su tipo original. Inicio, Hoy y Mi semana muestran descanso y dejan de exigir la sesión en el anillo y la racha. Las semanas cerradas anteriores mantienen sus mínimos.
- **Exclusiones**. Solo se genera con lista confirmada (incluso vacía) o caché válida de Firestore. Ante error se ofrece reintentar. El cuestionario espera la escritura de las exclusiones.
- **Caso de referencia del 17 al 19/12/2026**. La regeneración explícita del ejemplo permite espalda consecutiva por alternancia de dirección. H2 y H6 siguen vigentes. Registrar el jueves no replanifica automáticamente el viernes. La regresión y las decisiones pendientes están en la sección 34.
- **Armado automático**: al abrir la app (`useSemanaPlan` en `Layout`), con respuestas y sin la semana de este lunes, se arma con `construirSemana`: `armarSemana` (tipos de día) → `asignarFocos` (foco de cada día de gimnasio que falta, con las sesiones de fuerza ya hechas y el domingo anterior) → `elegirEjerciciosSemana` (ejercicios del bloque, auditados; básica y con máquinas, con los mismos principales), con evitar espalda, never, minutos, prioridades y workouts reales. Si existe, no se rehace, salvo que tenga reglas viejas (`reglas` < 4): entonces se rearma una vez desde hoy sin tocar los días entrenados. Al guardar el cuestionario se rehace desde hoy: los días pasados y los días con entrenamientos quedan como estaban.
- **Pantalla**: "Mi semana" y fechas ("lun 14 – dom 20 dic"); los 7 días con tipo, ✓ si está hecho (fuerza → Gimnasio, cardio Running → Running/Running largo, clase → Clase) y hoy resaltado. Gimnasio: nombre de la sesión (el del foco), el foco de las piernas (Cadera · Rodilla · Liviano · Solo tren superior), "+ Caminata"; al tocar, ejercicios con sus series y "Empezar" / "Versión corta". Arriba de la lista, si `asignarFocos` sugirió descanso o una sesión más liviana, una línea simple ("Esta semana: 3 sesiones para que tus piernas descansen"). "Cambiar este día" (solo esta semana, en `ediciones`; si pasa a Gimnasio se arma su rutina). "Editar mi plan" → `/plan/cuestionario`. Sin respuestas, `/plan` lleva al cuestionario.
- **Sesión del plan**: `/registro` con `state: { type: 'fuerza', plan: { lunes, dia, corta } }`. FuerzaFlow carga la rutina con la precarga de siempre, con la cantidad de series de la rutina (4 en el principal de abajo a 75/90 min), y en los pares que eligió el motor (no por posición: los saltos del principio no corren los pares; las rutinas viejas, por posición). Interruptor "Con máquinas" (solo sesiones del plan, apagado): cambia solo los accesorios, ida y vuelta, sin tocar principales, saltos ni ejercicios con series cargadas. Interruptor "Versión corta" (debajo, mismo estilo; apagado salvo que la sesión se abra corta): los dos primeros pares (sin perder la zona prioritaria de la sesión: si no quedó, cambia un accesorio o se suma al final) o la rutina completa, sin quitar ejercicios con series cargadas y combinable con "Con máquinas". El entrenamiento guardado lleva `planDia: { lunes, dia, nombre }` y se titula con el nombre de esa sesión del plan (Historial, detalle del día, resumen, Inicio).
- **Respuestas v1** (cuestionario viejo de 10 preguntas): se convierten al leer, sin migrar Firestore (objetivo, días disponibles → semana sugerida con esos días, día de la larga, clases fijas, minutos, lesión de espalda → `evitar.espalda`). Los campos viejos (equipamiento, nivel, plazo, lesiones, etc.) quedan en Firestore sin leerse.
- Al guardar escribe `data/plan` y el perfil: `diasSemana` (días que no son Descanso ni Extra) y `objetivo` (fuerza → 'Ganar fuerza', musculo → 'Ganar masa muscular', grasa → 'Tonificar', resistencia → 'Mejorar resistencia', salud → 'Bienestar general'; hoy no lo lee ningún cálculo). Ya no escribe `nivel`, `lesiones` ni `lesionesYes`.
- Preguntas eliminadas el 17/12: objetivos secundarios, plazo, días disponibles, tipo de rutina, nivel, equipamiento, lesiones, actividades fijas y cardio preferido (y antes, la rama de carrera). `utils/lesiones.js` se eliminó.
- **Semana del plan** (`construirSemana` en `semanasPlan.js`, desde el 18-12-2026 con el motor de focos; sin plantillas fijas ni piernas fuertes / suaves):
  - `armarSemana` (`semana.js`) solo arma los 7 días con su fecha y tipo (clase, caminata, días antes del inicio).
  - **Focos** (`asignarFocos`, `focos.js`): a cada día de gimnasio que falta (desde hoy y desde el inicio del plan) le da un foco (A cadera, B rodilla, C cadera, D liviano, S1 / S2 solo tren superior, FA / FB cuerpo completo) sin violaciones duras del auditor, contando las sesiones de fuerza ya hechas esta semana y el domingo anterior. Si hace falta, sugiere descanso (aviso en Mi semana).
  - **Ejercicios** (`elegirEjerciciosSemana` / `elegirEjerciciosFoco`, `ejerciciosFoco.js`): los de cada foco, fijos dentro del bloque de 6 semanas contado desde `plan.inicio` (semanas 1-6 = bloque 1, 7-12 = bloque 2), sin repetir en la semana (ni lo ya hecho), auditados; básica y con máquinas.
  - **Minutos** (`EJERCICIOS_POR_MINUTOS`, la única tabla): 30 → 4 · 45 → 5 · 60 → 6 · 75 → 6 · 90 → 7, más los saltos.
  - Vale para el armado automático, "Solo esta semana" / "Cambiar este día" y "Editar mi plan". Los días entrenados no cambian. Detalle: `LOGICA_TECNICA.md` secciones 27, 29, 30, 32 y 33.
- **Inicio del plan** (`data/plan.inicio`, 'YYYY-MM-DD'): se guarda la primera vez que se guarda el cuestionario (hoy). Editar el plan después ("Editar mi plan" o ✏️ "Todas las semanas") no lo cambia. Planes viejos sin inicio: la fecha guardada más vieja del documento (`creadoEl` o `actualizadoEl`; nunca después de la primera semana guardada) o, si no hay, el lunes de la primera semana guardada; se guarda una vez al abrir la app (`asegurarInicio`) para que no cambie con las ediciones.
- **Primera semana parcial**: en la semana del inicio, los días anteriores al inicio quedan fuera del plan (`antesDelPlan: true`, sin rutina ni sesión):
  - no cuentan en las planificadas ni en la extra, y no son "incumplidos";
  - en la tira se ven solo con la letra (sin ícono ni apagado de día pasado) y ✓ si se entrenó; en la semana desplegada y en la tarjeta del día dicen "Antes de empezar tu plan" y lo que se hizo, si hubo;
  - la tarjeta Hoy nunca ofrece como pendiente una sesión de esos días;
  - el anillo cuenta hechas / planificadas solo desde el inicio;
  - racha: el mínimo de esa semana es el menor entre 3 y las planificadas desde el inicio (con 0, la semana es neutra); los días entrenados antes del inicio cuentan igual para llegar al mínimo;
  - "Solo esta semana" no deja cambiarlos. Si el plan empezó un lunes, nada cambia.
- **Semanas armadas con las reglas viejas** (sin `reglas: 3`): al abrir la app se rearman una vez desde hoy (sin tocar días pasados ni entrenados, conservando las ediciones de "solo esta semana").

## Plan de carrera (eliminado)

Eliminado el 17/12, reemplazado por el plan semanal: el motor (`utils/planEngine/`), `/plan/plazo` (lleva a `/plan/cuestionario`; `/plan` ahora es "Mi semana"), las carreras intermedias, `progresoSemana` y la regeneración automática del Inicio. Los campos viejos de `data/plan` (`semanas`, `factibilidad`, `estado`, `motorVersion`, `generadoEl`) quedan en Firestore sin uso: no se leen ni se borran.

## Reglas de running conservadas (`utils/correr/`)

Lo que se va a reutilizar en el plan semanal, sacado del motor de carrera y sin nada que dependa de una carrera (todavía no lo usa ninguna pantalla):
- `constantes.js`: regla del 10 % (`PROGRESION_MAX = 1.10`, `VENTANA_DIAS = 30`, `REF_SEMANAS = 4`) y ritmos (`RITMO_*`).
- `historial.js`: `corridasReales`, `referencias` (larga de los últimos 30 días y km por semana de las últimas 4, desde el historial real; sin historial, 0), `round1`, `floor1`.
- `ritmos.js`: ritmo base (mediana de 60 días de Running, sin competencias), rangos corta/larga, `formatRitmo`, `ritmoTexto`.
- `textos.js`: `TERMINOS_PROHIBIDOS` (jerga que no puede aparecer en pantalla) y `EJERCICIOS_POR_MINUTOS`.
- Tests: `correr.test.js`. Detalle: `LOGICA_TECNICA.md`, sección 26.

## Biblioteca de ejercicios (`data/exercises.js`)

```js
{ id: 'glut_01', name: 'Hip Thrust', muscle: 'Glúteos', group: 'Glúteo mayor',
  level: 'A',            // A compuesto pesado · B compuesto sec. · C aislado · D core
  equip: 'Barra/Mancuerna', alt: 'Puente de Glúteo', secondary: 'Isquios',
  zone,                  // solo Abdominales: 'Superior' | 'Inferior' | 'Oblicuos'
  pattern: 'empuje_cadera', unilateral: false, unit: 'reps' | 'secs',
  tipo: 'fuerza' | 'pliometria' | 'movilidad',   // por defecto 'fuerza'
  runner: false,         // true en los útiles para corredores
  cargaLumbar,           // opcional; si falta se lee como false
  cargaEspaldaBaja }     // opcional; si falta se lee como false
```

**110 ejercicios, 14 grupos** (`MUSCLE_GROUPS`, en este orden): Glúteos 12 · Isquios 8 · Cuádriceps 12 · Abductores 8 · Aductores 4 · Gemelos 8 · Espalda 7 · Pecho 5 · Hombros 5 · Tríceps 6 · Bíceps 4 · Abdominales 12 · Core & Estabilidad 8 · Movilidad 11. `STRENGTH_MUSCLE_GROUPS` es la misma lista sin "Movilidad".

- **Campos `tipo` y `runner`**: `exercises` se exporta con `tipo: 'fuerza'` y `runner: false` por defecto. `getExerciseTipo(ex)` (`utils/exerciseTipo.js`) devuelve 'fuerza' si falta el campo (ejercicios propios, datos viejos). 92 de fuerza, 7 de pliometría, 11 de movilidad.
- **Campo `cargaLumbar`** (opcional, por defecto false): `true` en los 6 con carga externa alta sobre la columna: `cua_01`, `isq_01`, `glut_03`, `esp_02`, `cor_05` y `cor_06`. El plan, el generador y ✨ Sugerencia los sacan si el plan tiene `evitar.espalda` ("Peso en la espalda baja").
- **Campo `cargaEspaldaBaja`** (opcional, por defecto false): carga sostenida sobre la espalda baja. Lo llevan todas las bisagras (`glut_03` Kettlebell swing, `isq_01` Peso muerto convencional, `isq_02` Peso muerto B-stance, `hiperextensiones` Hiperextensiones, `landmine-rdl` Landmine RDL) y el remo inclinado sin apoyo `esp_02` Remo con barra. No lo llevan Remo polea baja, Remo con Mancuerna (una mano apoyada), Remo en prono (pecho apoyado) ni los jalones. Nunca van dos seguidos en una rutina generada ni en el mismo par del registro.
- **Pliometría** (`tipo: 'pliometria'`, nivel B, `pattern: 'salto'`, runner, conservan su músculo y cuentan en la recuperación): `pli_01` Pogos (saltos de tobillo) · Gemelos · secs; `pli_02` Saltos en sentadilla · Cuádriceps; `pli_03` Saltos al cajón · Cuádriceps · Cajón; `pli_04` Skater (salto lateral a una pierna) · Glúteos · unilateral; `pli_05` Zancadas con salto · Cuádriceps · unilateral; `pli_06` Bounds (zancadas saltadas largas) · Glúteos; `pli_07` Skipping · Gemelos · secs. Todos Sin equipamiento salvo `pli_03`.
- **Movilidad** (`tipo: 'movilidad'`, músculo "Movilidad", nivel C, secs, Sin equipamiento, `pattern: 'movilidad'`): `mov_01` 90/90 de cadera · `mov_02` Estiramiento de flexor de cadera en rodilla · `mov_03` Movilidad de tobillo en pared · `mov_04` Rotación torácica en cuadrupedia · `mov_05` Gato-vaca · `mov_06` Paloma · `mov_07` Estiramiento de isquios · `mov_08` Estiramiento de cuádriceps de pie · `mov_09` Estiramiento de gemelo y sóleo en pared · `mov_10` Apertura de pecho en pared · `mov_11` Estiramiento de hombro cruzado. Todos menos Gato-vaca son unilaterales y llevan "(por lado)" en el nombre.
- **Corredores** (`runner: true`, 18): nuevos `gem_05` Elevación de talones a una pierna y `gem_06` Elevación de tibial anterior (fuerza, Gemelos, nivel C, pattern dorsiflexion); además `isq_08`, `adu_01`, `glut_04`, `glut_05`, `glut_02`, `isq_02`, `gem_02`, `gem_03`, `cor_06` y los 7 de pliometría.
- **Decisión: pliometría y movilidad no entran en las rutinas automáticas** (generador y sus bloques, ✨ Sugerencia y rutinas del plan). Se registran a mano ("Agregar ejercicio" y "Cambiar" en FuerzaFlow) y quedan para el plan futuro. No tienen progresión (ni serie verde ni sugerencias de subir). `gem_05` es de fuerza y entra en el generador; `gem_06` se registra a mano (no trabaja el gemelo).
- **"Movilidad" no es un músculo entrenado**: no va a `muscleGroups` del workout ni cuenta para recuperación, punto "entrenado recientemente", músculos de la semana o días sin entrenar (`isTrainedMuscle`).
- **Biblioteca**: filtro por tipo Todos / Fuerza / Pliometría / Movilidad / Corredores (`matchesTipoFilter`).
- **20 por tiempo** (`unit: 'secs'`): `cua_07`, `adu_01`, `obl_03`, `cor_01`, `cor_04`, `cor_05`, `cor_06`, `pli_01`, `pli_07` y los 11 de movilidad.
- **Clasificación ampliada (Fases 2 y 2b, cerradas)**: músculos principales, secundarios y estabilizadores, patrón anatómico, familia, columna, equipo, región, conteo por lado, vías de progresión, alternativas por id y fuentes, en `data/exerciseMetadata.js`. Desde la Fase 3 la usan el plan, el filtro de espalda y los nombres de sesión. Informes en `docs/biblioteca/` (se generan con `node scripts/generar-biblioteca.mjs`). Detalle: LOGICA_TECNICA.md, sección 35.
- **Nombres anteriores** (`EXERCISE_NOMBRES_ANTERIORES`): 10 ejercicios renombrados con el mismo id. El nombre viejo se reconoce en el historial, en los `alt` y en los buscadores; Firestore no se reescribe. Tabla en LOGICA_TECNICA.md, sección 35.
- **Alias** (`EXERCISE_ALIASES`): `glut_11`→`glut_02`, `glut_12`→`glut_05`, `hom_07`→`hom_03`, `bic_05`→`bic_02`, `isq_07`→`isq_06`, `hom_04`→`esp_07`. El historial guarda el id viejo; se traduce al leer (`utils/exerciseAliases.js` en WorkoutsContext, db.js y WorkoutDraftContext).
- **Decisiones de producto (no marcar como deuda ni como duplicados)**:
  - `abd_04` "Hip Abduction de pie con banda" y `glut_08` "Abducción con banda" son ejercicios distintos. No se fusionan.
  - `abd_02` "Apertura y cierre de piernas con tobilleras" (boca arriba, aductores) y `glut_patada_lateral` "Patada lateral con tobillera (de pie o de costado)" (abductores) son ejercicios distintos. No se fusionan.
  - Los ids no se renombran porque están guardados en los workouts. Incluye los ids cuyo prefijo no coincide con el músculo (`isq_03` en Glúteos; `glut_08`, `glut_09`, `glut_patada_lateral` y `glut_abd_pausa` en Abductores; `obl_04` en Core & Estabilidad) y los que están fuera del esquema `xxx_NN` (`glut_reverse_frog`, `glut_patada_lateral`, `glut_abd_pausa`, `hiperextensiones`, `landmine-rdl`, `cruces-polea`, `plancha-arrastre-mancuerna`).
  - `glut_reverse_frog` (antes "Reverse Frog") y `glut_abd_pausa` (antes "Abducción con pausa") siguen en el catálogo. Ya no se borran los ejercicios propios con esos nombres.
- `exDisplayName(e)` (FuerzaFlow, BibliotecaTab) agrega la zona: "Crunch (Superior)".
- Los ejercicios propios (`customExercises`) no tienen `pattern` ni `tipo` (cuentan como fuerza): el generador no los usa. Su músculo se elige entre `STRENGTH_MUSCLE_GROUPS`.

## Rutinas pre-armadas (`data/routines.js`)

| ID (no cambiar) | Nombre | Músculos |
|---|---|---|
| `rutina-cadena-posterior` | Isquios y Espalda | Isquios, Espalda |
| `rutina-empuje-vertical` | Piernas y Hombros | Cuádriceps, Glúteos, Hombros |
| `rutina-empuje-horizontal` | Pecho y Glúteos | Glúteos, Pecho |
| `rutina-fuerza-accesoria` | Fuerza Accesoria | Cuádriceps, Hombros, Tríceps, Bíceps, Gemelos |
| `rutina-gluteos` | Glúteos | Glúteos |

Entrada: `{ id, level, sets, muscle, alt }`; `alt` es solo display.

---

## Generador de rutinas (`utils/routineGenerator.js`)

`generateRoutine({ muscles, blocks?, count, equip, workouts, regenerate, neverIds?, patternsByMuscle?, referenceDate?, evitarEspalda? })`, usado por `GeneradorTab`, el modo Generador de `FuerzaFlow`, la sugerencia diaria y la rutina de regreso.
- Solo usa ejercicios de tipo 'fuerza' (pool filtrado al importar el catálogo). "Movilidad" no se ofrece como músculo ni se genera.
- Principal (nivel A/B) por historial de 56 días; accesorios al azar al regenerar.
- Reglas duras (`hardRulesOk`): nunca repite `pattern` consecutivo, nunca dos con `cargaEspaldaBaja` seguidos y nunca dos unilaterales de tren inferior seguidos; compuestos antes que aislados; core al final.
- Desempate (regla blanda, solo a igual prioridad): preferir el mismo equipamiento que el ejercicio anterior (`sameEquip`), para no cambiar de lugar en el gimnasio.
- **Filtro de espalda**: `GeneradorTab` y el generador y ✨ Sugerencia de `FuerzaFlow` leen el plan guardado (`usePlan` + `normalizeRespuestas`) y, con `evitar.espalda`, pasan `evitarEspalda: true`: se excluyen los 6 `cargaLumbar` (entre ellos Sentadilla Libre y Peso muerto convencional). La lista `never` se respeta como antes (la pasan la rutina de regreso y la sugerencia diaria; estas pantallas no la pasan).
- Reparto de `count` por bloque: `floor(count/bloques)` + resto a los primeros.
- Grupos (`MUSCLE_BLOCKS`): Piernas · Tracción · Empuje · Brazos, plantillas de 6 huecos por patrón.
- Cantidad 3–6 sin grupos, 3–8 con grupos; por defecto 4.
- Equipamiento: "Máquinas" o "Solo básico". "Máquinas" es solo la etiqueta: el valor interno sigue siendo `'Gym completo'` (`EQUIP_OPTIONS` en `routineGenerator.js`, todo el catálogo). **Se elige en cada pantalla; no usa `profile.equipamiento`.**
  - "Solo básico" (`isBasicEquip`): palabras básicas (por palabra, singular y plural, sin acentos) sin (cualquier "Sin ..."), mancuerna, banda, tobillera, banco, step, escalón, cajón, kettlebell, fitball y pared; "Banco romano" no es básico. Con opciones separadas por "/" o "," alcanza con una básica; dentro de una opción, las partes unidas con "+" tienen que ser todas básicas ("Banco + Mancuernas" sí, "Banco + Barra" no). Pasan 70 de los 92 de fuerza.
- Aviso de rutina incompleta con `generateRoutineDetailed` + `routineNotices`.
- Nombre de la rutina generada: `nombreSesion` de los ejercicios generados (ver "Nombre de los entrenamientos de fuerza"). Reemplaza al viejo "Generada: …" (`generatorRoutineName`, borrado). Las pre-armadas y las rutinas que la persona ya guardó con nombre no cambian.
- Punto ámbar "entrenado recientemente": 72 h en GeneradorTab, 48 h en FuerzaFlow.
- **✨ Sugerencia** (modo libre de FuerzaFlow, `suggestNextExercise`): recomienda un ejercicio a agregar con la misma lógica de patrón/historial, las mismas reglas duras, el filtro de espalda y el desempate por equipamiento.

---

## Nombre de los entrenamientos de fuerza (`utils/sessionName.js`)

`nombreSesion(exercises)` titula un entrenamiento de fuerza (o una rutina generada) por sus músculos, por ejemplo "Glúteos y Espalda". Se calcula al mostrar: no se guarda ni se migra nada en Firestore.
- Define el nombre de cada bloque el músculo de sus ejercicios principales (fuerza, nivel A o B, multiarticulares); si no hay ninguno, el de más series directas. Los saltos y accesorios no lo definen. Movilidad no cuenta.
- Abajo = Glúteos, Isquios, Cuádriceps, Abductores, Aductores, Gemelos · Arriba = Espalda, Pecho, Hombros, Tríceps, Bíceps · Core = Abdominales, Core & Estabilidad.
- Nombre: "[abajo] y [arriba]". Sin arriba, los dos de abajo; sin abajo, los dos de arriba; un solo músculo, ese solo. Core solo aparece si no hay ningún otro músculo.
- Empates: el que aparece primero en la rutina (la lista de ejercicios). Sin ejercicios válidos: "Fuerza".
- Dónde se usa: título de la tarjeta del historial y de "Últimas sesiones" de Progreso (`SessionCard`; el subtítulo con la lista de músculos no cambia), "Último entrenamiento" y detalle del día (`WeekCalendar`) en Inicio, el aviso "¿Continuás donde lo dejaste?", el resumen post-guardado (`WorkoutSummary`) y el nombre de la rutina del generador. "Fuerza" como categoría (gráficos, porcentajes por tipo, colores, filtros, `PeriodResume`, `StrengthCard`) no cambia.

---

## Flujo de registro (WorkoutWizard)

1. **Tipo**: Fuerza / Cardio / Clase.
2. **Detalle**: FuerzaFlow / CardioFlow / ClaseFlow.
3. **Sensación**: en fuerza, esfuerzo de la sesión 1-10 (`rpe`); en cardio y clase, cansancio general 1-10; los dos opcionales. Nota y (solo fuerza) "Duración (min)" precargada del cronómetro (si marcó 5 min–4 h y la fecha es hoy).

- **Al guardar**: `saveWorkout` con ID fijo (tope 8 s; si no confirma, queda en la cola offline con el mismo ID). Después muestra `WorkoutSummary` (en fuerza, con el nombre de `nombreSesion` arriba de ejercicios y series).
- **Entrenamiento en curso**: `workout_in_progress_{uid}` + `data/workoutInProgress` (debounce 5 s). Al reabrir, Inicio ofrece continuar si tiene contenido real y menos de 7 días.
- **Header fijo** durante la sesión con fecha, cronómetro y Cancelar.
- **Navegación con estado**: `/registro` con `location.state = { type, routineId }` precarga tipo y rutina.

### FuerzaFlow
- **Modos**: pre-armada (builtin o propia), libre (elige músculos; `intercalateExercises` alterna inferior/superior, core al final) y generador inline.
- **`buildEntry(ex)`**: arma `{ exerciseId, name, muscle, originalMuscle, unit, sets }` con la última sesión real de ese ejercicio. Sin historial: 3 series de 10 reps (A/B) o 12 (C/D), o 30 s si es por tiempo.
- **Precarga = última sesión real tal cual** (mismas series, pesos y reps). Las sesiones viejas con series `isExtra` se precargan completas; la marca se ignora.
- **Freno por esfuerzo**: si la última sesión de fuerza (cualquier ejercicio) tuvo esfuerzo 9 o 10 (`rpe`; en las viejas, `fatigue`), ningún ejercicio ofrece "+ peso": solo "+ reps" (o nada si no aplica), con el texto "Tu última sesión fue muy exigente: hoy sumá repeticiones".
- **Series que bajan de peso** (sin orden, p. ej. 25·23·21): "+ peso" sube la última serie al menos hasta el peso de la serie anterior (21 → 23), nunca por debajo.
- **Listos para subir**: en Mi semana, al lado de cada ejercicio de la rutina con "+ peso" disponible, "Podés subir a X kg"; en la tarjeta Hoy (gimnasio o pendiente), "Hoy podés subir peso en N ejercicios". Mismo cálculo que la serie verde (`listosParaSubir`), se hace al mostrar (no se guarda en el plan); no aparece después de un parate largo (baja de pesos) ni con el freno.
- **Serie de progreso** (serie verde): cuando corresponde progresar, la sugerencia se aplica sobre UNA serie que ya existe, la que indica `getProgressionAdvice` (`setIndex`); nunca se agrega una fila.
  - Las series de aproximación (las del principio con peso ≤ 80 % del más alto) no cuentan ni reciben sugerencia.
  - Series de trabajo con el mismo peso: doble progresión (2 sesiones con el promedio en el techo + bono por salto; 1 en modo regreso) → la última serie.
  - Escalera en curso (ej. 23·23·25): si todas las series del peso más alto llegaron al mínimo del rango, se sube a ese peso la última serie más liviana (alcanza 1 sesión).
  - Peso corporal y segundos: "+ reps" / "+ seg" (y "+ peso" donde ya existía) sobre la última serie.
  - La serie verde muestra "+ peso" y "+ reps": tocar una aplica sus valores; sin tocarla, queda (y se guarda) con lo precargado. Editarla a mano también vale. Borrarla la borra como a cualquier otra (la sugerencia no pasa a otra serie).
  - Nunca sugiere menos peso que el de la serie que se progresa.
- **"+ Serie"**: agrega una serie común, copia de la última (mismo peso y reps). No se escribe más `isExtra`.
- **Alternativa** (toggle original ↔ alt con `originalExerciseId`), **Cambiar** (filtra por `originalMuscle`), **Agregar ejercicio** y **crear ejercicio propio** (`custom_…`, nivel C).
- **Pares** (`utils/superseries.js`, `armarGrupos`): con los ejercicios en el orden cargado se arman pares 1+2, 3+4, 5+6… si son compatibles (tren inferior + superior, o empuje + tracción; sin el mismo patrón ni dos con `cargaEspaldaBaja`). Core, pliometría, movilidad y ejercicios propios van sueltos; un par no compatible queda como dos sueltos. Vale para cualquier rutina cargada y se recalcula con cada cambio de la lista. En pantalla, los dos van en un recuadro con el título "Par 1 · Hacé una serie de cada uno y después descansá" (sin la palabra "superserie").
- **Descanso** (`descansoPorDefecto`, reemplaza a `getRestTimer(objetivo)`, borrado junto con `OBJETIVO_PARAMS`): suelto 120 s si es nivel A o B, 75 s si es C o D; en un par, el primero no tiene timer ("Pasá al siguiente") y el segundo lleva 120 s si alguno de los dos es A o B, 75 s si no. El elegido a mano con ✏️ (`restSecs`) se respeta. `InlineRestTimer` dentro de cada ExerciseCard.
- **Semana de descarga activa**: línea de referencia "probá con ~X kg" (peso × 0.65). No cambia la precarga.

---

## Inicio (`pages/Inicio.jsx`)

Alrededor del plan (17/12). La lógica es pura en `utils/weekPlan/inicioPlan.js` (`estadoHoy`, `tiraSemana`, `anilloSemana`), sobre la semana guardada del plan (sección "Mi semana") y el historial. Orden de arriba hacia abajo (`InicioBloques`):
1. **Saludo y fecha** (HeroPortada). Justo debajo, si hay un borrador con contenido, el aviso **"¿Continuás donde lo dejaste?"** (Continuar / Descartar; ya no es un modal). Después, el banner "Semana de descarga activa" si `settings.deloadActive`.
2. **Anillo "Esta semana" + "Racha semanal"** (`AnilloSemana`, 2 tarjetas de 140 px lado a lado):
   - Con plan: sesiones planificadas hechas / planificadas (sin contar la extra). Completo → número dorado con 🏅; si además hizo la extra, ⭐.
   - Sin plan: días entrenados sobre `diasSemana`, como antes. La racha sigue igual (FlipCard; dorso "Tus mejores rachas").
3. **FraseDiariaCard**: frase pre o post entrenamiento del día.
4. **Plan semanal** (`PlanSemanal`):
   - Arriba a la izquierda, gris y chico, "Plan semanal" y un ✏️ que abre un menú: **"Solo esta semana"** (hoja con los 7 días y el selector de tipo; la lógica de "Cambiar este día": se guarda en las ediciones de la semana, un día que pasa a Gimnasio arma su rutina y el plan base no cambia; los días que ya pasaron o con entrenamiento registrado no se pueden cambiar) y **"Todas las semanas"** (`/plan/cuestionario` directo en "¿Qué querés hacer cada día?"; al guardar vuelve al Inicio).
   - Tira L M X J V S D con el ícono del tipo y ✓ si está hecho; hoy resaltado; los días que ya pasaron, con el ícono apagado (gris y poca opacidad) y el ✓ visible si se entrenó.
   - Flecha ⌄ gris dentro de la tira, debajo de la D: despliega debajo la semana completa (una fila por día: día, tipo, rutina, "+ Caminata", ✓; pasados apagados). Abierta, la flecha gira (⌃). Solo para ver.
   - Tocar un día abre debajo su **tarjeta** (solo para ver): si no pasó (u hoy sin entrenamiento), lo planificado (gimnasio: rutina, foco de las piernas — Cadera, Rodilla, Liviano o Solo tren superior —, "+ Caminata" y los ejercicios en pares con sus series; los demás tipos con una línea corta); si pasó o tiene entrenamiento, lo que se hizo (el detalle del día) o "No registraste entrenamiento" y lo planificado apagado. Entre la tarjeta y la semana desplegada hay una sola abierta; tocar el mismo día la cierra.
   - Sin plan: sin título, ✏️ ni flecha; solo la tira con los días entrenados.
5. **Tarjeta "Hoy"** (`HoyCard`):
   - **Gimnasio**: "HOY", "[nombre de la rutina] · N ejercicios", "+ Caminata al final" si corresponde y "Empezar" (la versión corta se elige en el registro).
   - **Running / Running largo**: "Running" o "Running largo" (lugar reservado para una línea de objetivo) y "Registrar" (cardio con Running precargado; el largo con "Salida larga").
   - **Clase**: "Clase · Strong" y "Registrar" (clase precargada).
   - **Extra**: "Día extra (opcional)" con "Gimnasio corto" (versión corta de la próxima sesión de gimnasio pendiente o, si no hay, de la última de la semana; no marca hecho ese día) y "Running suave".
   - **Descanso**: "Hoy descansás".
   - **Ya hecho hoy**: "¡Listo por hoy! ✓" y "Próxima: [día] · [tipo o rutina]".
   - **Pendiente**: si hoy es Descanso o Extra y quedó un gimnasio anterior de la semana sin hacer, "Te quedó pendiente [rutina] del [día]" · "Hacerla hoy".
   - **Sin plan**: "Iniciar plan" · "Contanos tu objetivo y armamos tu semana" · "Empezar" → `/plan/cuestionario`.
6. **Último entrenamiento** (`UltimoEntrenamiento`): lo de siempre y, al tocarlo, se despliega el detalle de cada entrenamiento de esa fecha (fuerza: ejercicios con series y músculos; cardio: km, tiempo, ritmo y esfuerzo; clase: tipo, duración y esfuerzo); se cierra al volver a tocarlo.

Se sacaron el 17/12: la sugerencia diaria, la tarjeta "Rutina de regreso", PlanCard, WeekCalendar y el banner de los lunes "Entrenaste el sábado…". La tarjeta Hoy ya no tiene "Versión corta" ni "Ver mi semana".

Modales (`homeNotices.js`, uno por vez, cada uno una vez por carga de la app), en este orden de prioridad:
1. Racha cortada.
2. Inactividad: 14+ días sin entrenamiento real; pregunta el motivo y lo guarda en `profile.inactividad`.
3. Resumen semanal: los lunes, sobre la semana pasada.

El historial se recarga al volver la app a primer plano y al cambiar el día (chequeo cada 60 s).

---

## Baja automática de pesos después de un parate (`utils/returnRoutine.js`)

- Con **15 días o más** desde el último entrenamiento de FUERZA (de cualquier ejercicio; cardio, clase y tabata no cuentan), la precarga de cada ejercicio de esa sesión baja el peso. Vale para cualquier sesión de fuerza: plan, generador, pre-armada o a mano.
- Porcentaje (`getReturnReductionPct`, el de la ex rutina de regreso): 15–28 días 10 %, 29–56 días 15 %, 57+ días 20 %; +5 % si `nivel` es principiante y +5 % si el parate fue por enfermedad o lesión.
- Cartel arriba del registro: "Volvés después de N días: bajamos los pesos un X %". Los pesos se editan como siempre.
- Solo la primera sesión: al guardarla ya hay un entrenamiento de fuerza reciente. El modo regreso de la progresión (`reentry.js`) no cambia.

---

## Racha

- **Racha semanal** (`computeStreak` en `utils/streak.js`, vía `useStreak`): semanas lunes–domingo seguidas que llegaron a su mínimo. Días que cuentan: días distintos con entrenamiento real (`REAL_WORKOUT_TYPES`: fuerza, cardio, clase, tabata).
  - **Mínimo de cada semana**: el menor entre 3 y las sesiones planificadas de esa semana en `data/plan.semanas` (sin la extra; en la semana del inicio, solo desde el inicio). Sin plan guardado para esa semana, 3. Con 0 planificadas, la semana es neutra (no suma ni corta).
  - Días ≥ mínimo: suma 1. Días < mínimo (0, 1 o 2): corta. Ya no hay semanas neutras de 1 o 2 días.
  - Justificadas guardadas en `profile.semanasJustificadas` (viaje, enfermedad, lesión; 'otro' no): no cortan, hasta 3 seguidas.
  - La semana en curso nunca corta y suma recién cuando llega a su mínimo.
  - Se recalcula todo el historial con esta regla (current, record e historial): el récord puede bajar, porque las rachas viejas que se sostenían con semanas de 1 o 2 días ahora se cortan ahí.
  - **Fuego apagado**: en la tarjeta (Inicio y Progreso), el 🔥 se ve gris y con poca opacidad mientras la semana en curso no llegó a su mínimo, y también con racha 0; el número no cambia y no hay texto nuevo.
  - **Aviso de racha cortada**: solo por un corte de la semana pasada (un corte más viejo, que aparece solo por el recálculo, no avisa).
  - Devuelve `{ current, record, history, currentInicio, currentFin }`. La usan Inicio, Progreso y el aviso de racha cortada.
- **Semanas cumplidas** (`computeSemanasCumplidas`, progressStats; antes `computeWeeklyStreak3Plus`): total histórico, no consecutivo, de semanas que llegaron a su mínimo (el mismo de la racha). Se muestra en el dorso de la tarjeta de Inicio ("N semanas cumplidas en total").
- **Logros y medallas semanales**: eliminados el 2026-12-14 (vitrina, medallas, tarjeta de Progreso y chequeo al guardar). De ese código se conservó la rotación semanal determinista en `utils/weekRotation.js`.

---

## Pantalla Progreso

`ProgresoPage.jsx`, una sola columna (máx. 430 px).
- **Selector de período**: Semana pasada · 15 días · Este mes (por defecto) · Mes pasado · 3 m · 6 m · Año · Todo. Cada período se compara contra el anterior de igual duración.
- **Secciones**, en orden:
  1. Encabezado.
  2. **Tus números** (racha actual, mejor racha, entrenamientos, tiempo).
  3. **Constancia** (semana en curso + barras).
  4. **Evolución**:
     - Fuerza: "Mejoraste en X de Y ejercicios", con `computeStrengthProgress`.
     - Cardio: "Ver cardio" → `/progreso/running`.
     - Bienestar: esfuerzo percibido, `BodyBlock`.
  5. **Desde el inicio**.
  6. **Rachas** (tarjeta con el mismo frente que Inicio, "Racha semanal" + 🔥 con el número, y dorso "Este mes"; + ranking con podio).
  7. **Resumen del período**: su "Mejoraste en N ejercicios" usa el mismo conteo que la tarjeta Fuerza.
  8. **Últimas 5 sesiones**.
- **Running** (`/progreso/running`, `computeRunningDetail`):
  - Distancia (barras por semana o por mes).
  - Ritmo (eje invertido y media móvil de 3).
  - Esfuerzo.
  - Conclusión (≥ 6 carreras).
  - Récords (mejor ritmo solo en carreras ≥ 3 km).
  - Lista de carreras.

## Pestaña Historial

`/historial`:
1. Título con el total de sesiones.
2. `MonthCalendar` (color por tipo; tocar un día abre su detalle).
3. `SessionList` con todas las sesiones agrupadas por mes, con 🏆 si hubo PR.

---

## Auth y carga del perfil

`AuthContext` expone `{ user, profile, settings, profileStatus, loading, authTimedOut, retryProfile, updateProfile, completeOnboarding, updateSettings }`.
1. Sin usuario → `AuthScreen`.
2. Carga perfil + settings (tope 15 s). Si falla → pantalla "Reintentar" (nunca onboarding).
3. Onboarding solo si el servidor confirma que no hay perfil o `onboardingDone !== true`.
4. Con el perfil listo, si falta algún dato básico (`missingBasicFields`), la pantalla de datos faltantes antes de la app.

`screenFor` en `utils/profileLoad.js`. `updateProfile` es optimista y escribe con `setDoc` merge.

---

## Fechas — convención

Fechas de workouts: strings `'YYYY-MM-DD'` en hora local, comparadas como strings. Para ordenar workouts ("la última sesión") se usa `compareWorkoutsDesc` (`utils/workoutOrder.js`): a igual fecha, desempata por `createdAt` (Timestamp, caché serializado o ms) o `_draftCreatedAt`; sin ese dato, queda como más viejo. `getTodayLocal()` / `dateToLocal()` (`utils/dates.js`); semanas lunes–domingo (`getWeekStartLocal`, `utils/weeks.js`).

## localStorage

| Key | Contenido |
|---|---|
| `workouts_cache_{uid}` | Historial completo (se recorta a 300/100 si no entra) |
| `workout_in_progress_{uid}` | Entrenamiento en curso |
| `workout_draft_{uid}` | Cola offline de workouts sin confirmar |
| `workout_start_ts` | Inicio del cronómetro de sesión |
| `daily_strength_alt_{uid}` | Alternativa de fuerza cacheada |
| `weekly_summary_{lunes}` | Resumen semanal ya mostrado |
| `post_frase_{fecha}` | Frase del día |
| `plan_draft_{uid}` | Borrador del cuestionario del plan (`{ step, respuestas, savedAt }`) |
| `plan_cache_{uid}` | Último `data/plan` leído o guardado, con las semanas (tarjeta del Inicio, Mi semana, registro y cuestionario al instante) |

---

## Diseño visual

- Paleta (`app.*`): fondos `#0D0D12` / `#13131A` / `#1A1A26`; violeta `#7C5CBF` / `#9B7FD4`; texto `#F0EEF8`, muted `#9090A8`; coral `#E57373`, ámbar `#F59E0B`, dorado `#D4AF37`.
- Mobile-first, `max-w-mobile = 430px`.
- PWA con vite-plugin-pwa (`generateSW`).

## Convenciones del código

- Comentarios de sección `// ─── Nombre ───`.
- Pickers con `exDisplayName(e)`. `originalMuscle` se preserva al reemplazar; `originalExerciseId` marca la alternativa activa.
- Todo número visible pasa por `utils/format.js` (sin `toFixed` ni `${x}kg` en la UI).
- Texto dinámico en filas flex: `min-w-0` + `truncate`/`break-words`; fijos con `shrink-0`; probar a 320 px.
- Tests: `npm test` (vitest). Build: `npm run build` → `dist/` (fuera de git). Deploy: `firebase deploy --only hosting`.

---

## Pendiente / no implementado

- **Plan semanal**: las semanas y rutinas del plan se arman con el motor de focos (ver "Mi semana"). Las reglas de running a reutilizar están en `utils/correr/`.
- **Reglas de frecuencia por músculo/objetivo**: no existen fuera del plan semanal (que ubica gimnasio, running y clases).
- **Uso de `fechaNacimiento`, `pesoKg` y `alturaCm`**: se piden y se guardan, pero ningún cálculo los usa todavía.
- **Series y reps por objetivo**: no existen (`OBJETIVO_PARAMS` se borró el 17/12; el descanso depende del ejercicio).
- **Favoritos**: no hay UI para marcarlos. La lista `never` se edita solo desde el cuestionario del plan ("Ejercicios que no hacés").
- **`settings.restTimerSeconds`**: se edita en Configuración pero el timer usa el objetivo.
- **Esfuerzo por ejercicio**: en fuerza solo existe el esfuerzo de la sesión (`rpe`), no por ejercicio.
- **Técnica de carrera** (drills de running): no hay ejercicios ni categoría.
- **Plan con pliometría, movilidad y corredores**: los ejercicios existen (ver Biblioteca), pero solo se registran a mano.
