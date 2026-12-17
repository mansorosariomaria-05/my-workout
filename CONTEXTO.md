Última actualización: 2026-12-17 · commit 3ff79c2

# Contexto técnico — My Workout

Describe la app tal como está en el código, para que cualquier instancia de Claude Code pueda retomar el trabajo sin explicaciones adicionales. Reglas, fórmulas y umbrales en detalle: `LOGICA_TECNICA.md`. Lo que **no** existe está en "Pendiente / no implementado", al final.

---

## Qué hace la app

PWA móvil de registro de entrenamientos personales (React 18 + Vite 5 + Tailwind + Firebase 10: Auth con Google y Firestore con caché persistente; hosting en Firebase, proyecto `my-workout-ro`). El usuario puede:
- Registrar sesiones de **Fuerza** (ejercicios, series, reps/segundos, peso), **Cardio** y **Clase**.
- Ver sugerencias de **progresión de carga** por ejercicio (doble progresión).
- Ver una **sugerencia diaria** de qué entrenar, calculada solo a partir del historial.
- Con objetivo principal **carrera**, generar un **plan semana por semana** hasta la fecha de la carrera (centrado en el gimnasio, con corridas corta y larga, cada una con km y rango de ritmo; todavía sin días ni ejercicios).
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
    Inicio.jsx                 # Home completa (~44 KB: tarjetas, sugerencia diaria, avisos y modales)
    Registro.jsx               # WorkoutWizard (lee location.state)
    PlanCuestionario.jsx       # /plan/cuestionario (sin barra inferior): carga, borrador, guardado y generación
    PlanPlazo.jsx              # /plan/plazo (sin barra inferior): plazo insuficiente y sus tres opciones
    PlanPage.jsx               # /plan: vista de solo lectura del plan generado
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
      FatigueInput.jsx         # Cansancio general 1-10, opcional
      RpeInput.jsx             # Esfuerzo de la sesión 1-10 (cardio y clase), opcional
      WorkoutSummary.jsx       # Pantalla de celebración post-guardado (se cierra sola a los 8 s)
    rutinas/
      RutinasPage.jsx          # Tabs: Pre-armadas · Biblioteca · Generador
      PreArmadasTab.jsx        # Rutinas builtin + propias
      BibliotecaTab.jsx        # Catálogo con historial por ejercicio
      GeneradorTab.jsx         # Generador por patrón (routineGenerator.js)
    inicio/
      HeroPortada.jsx          # Saludo con fondo degradado (120 px); ícono a Configuración
      WeekCalendar.jsx         # Tira de 7 días; tocar un día abre su detalle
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
    plan/OtraCarreraForm.jsx   # Formulario chico para agregar una carrera intermedia (cuestionario y /plan)
    plan/PlanView.jsx          # Lista de semanas del plan con la factibilidad arriba
    plan/PlazoView.jsx         # Pantalla de plazo insuficiente
    inicio/PlanCard.jsx        # Tarjeta del plan en el Inicio (estados en estadoTarjetaPlan; esta semana con progresoSemana)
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
    usePlan.js                 # data/plan con caché local (plan_cache_{uid})

  services/
    db.js                      # Todas las operaciones Firestore
    auth.js                    # Google sign-in
    planSync.js                # Guardar respuestas + generar + guardar el plan (con tope sin conexión)

  data/
    exercises.js               # 110 ejercicios, MUSCLE_GROUPS, STRENGTH_MUSCLE_GROUPS, EXERCISE_ALIASES, canonicalExerciseId
    routines.js                # 5 rutinas pre-armadas
    frases.js                  # FRASES_PRE / FRASES_POST
    clases.js                  # CLASES (registro de clase y actividades fijas del plan)

  utils/
    progression.js             # OBJETIVO_PARAMS, REP_RANGES, getRestTimer, getProgressionAdvice (aproximación, escalera, doble progresión), opciones + peso / + reps, Epley, bono por salto
    weights.js                 # STANDARD_WEIGHTS, getNextWeight, floorWeight, applyDeloadMultiplier
    progressSet.js             # Serie de progreso (serie verde), precarga tal cual, "+ Serie", limpieza al guardar
    routineGenerator.js        # generateRoutine / generateRoutineDetailed / routineNotices, MUSCLE_BLOCKS
    dailySuggestion.js         # computeDailySuggestion + alternativa de fuerza
    returnRoutine.js           # Rutina de regreso (15+ días sin fuerza)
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
    exerciseAliases.js         # Traducción de ids viejos a canónicos al leer
    exerciseUnit.js            # getExerciseUnit: 'reps' | 'secs'
    sessionDuration.js         # Duración real de la sesión de fuerza
    optionalFields.js          # Fatiga / duración sin cargar → null
    planAnswers.js             # Cuestionario del plan: opciones, validaciones, condicionales, sync con el perfil, borrador
    planEngine/                # Motor del plan (puro): constantes, historial, ritmos, factibilidad, carrera, index; textos.js y progresoSemana.js (pantallas)
    workoutSave.js · draftQueue.js · draftResolution.js · workoutCache.js · withTimeout.js
    workoutOrder.js            # compareWorkoutsDesc: fecha y, a igual fecha, momento de creación
    profileLoad.js             # Estados de carga del perfil + screenFor
    basicProfile.js            # Datos básicos: calcAge, validaciones por campo, missingBasicFields
    lesiones.js                # lesionesYesFor (lo usa el cuestionario del plan)
    sessionName.js             # nombreSesion: nombre de un entrenamiento de fuerza por sus músculos
    workoutTypes.js            # TYPE_COLORS y etiquetas por tipo
    dates.js · weeks.js · format.js · genero.js
```

---

## Firestore — estructura de datos

```
users/{uid}/
  data/profile           → perfil (ver tabla de campos)
  data/settings          → { deloadActive, deloadsCompleted, restTimerSeconds, coverUrl }
  data/plan              → { version: 1, respuestas, actualizadoEl }                        (cuestionario)
                           + { estado, motorVersion, generadoEl, factibilidad, semanas }     (motor; ver "Plan de carrera")
  data/achievements      → SIN USO desde 2026-12-14 (logros eliminados). Los datos quedan; nadie los lee ni escribe
  data/favorites         → { ids: [...] }   (sin UI: nadie lo lee ni escribe hoy)
  data/never             → { ids: [...] }   (se lee; no hay UI que lo escriba)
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
  regreso: true, regresoPct: 15,           // solo si vino de la "Rutina de regreso"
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

**Esfuerzo de la sesión (`rpe`)**: opcional, 1-10 o `null`, en cardio y clase (no en fuerza). Guía: 1-2 Muy fácil · 3-4 Fácil (frases completas) · 5-7 Moderado a exigente (frases cortas) · 8-9 Muy duro (palabras sueltas) · 10 Máximo. Es distinto de `fatigue` ("Cansancio general", cómo llegaste, se pide en el paso final): `rpe` mide lo exigente que fue la sesión y se pide en el paso de detalle. Los dos datos son para el plan de entrenamiento; hoy solo se muestran (Historial, detalle del día en Inicio, resumen post-guardado). Los workouts viejos no tienen `runType` ni `rpe`: se leen como `null` (`readRunType`, `readRpe`), sin migración.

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
| `objetivo` | `FuerzaFlow` → `getRestTimer(objetivo)` = descanso por defecto entre series | 90 s |
| `nivel` | Solo `returnRoutine.js` (+5 % de reducción si empieza con "principiante") | sin el +5 % |
| `diasSemana` | Sugerencia diaria (descanso), anillo de Inicio, objetivo semanal de Progreso | 3 |
| `lesiones` / `lesionesYes` | Nadie: solo los escribe el cuestionario del plan; no los lee ningún cálculo | — |

Desde el 15-12-2026 los escribe el **cuestionario del plan** al guardar (ver "Cuestionario del plan"): `diasSemana` (cantidad de días disponibles), `nivel` (`'principiante' | 'intermedio' | 'avanzado'`), `lesiones` + `lesionesYes` y `objetivo` (mapeo provisorio). Configuración ya no los edita. Quien todavía no respondió el cuestionario sigue con los valores de la tabla (o los que eligió antes en "Mi perfil").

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
- **Plan**: botón "Editar respuestas del plan", que abre el cuestionario. La sección "Mi perfil" (objetivo, nivel, días por semana y lesiones) ya no existe.
- Ya no edita objectives, tipos preferidos, sesiones de fuerza, tipo de rutina ni equipamiento.
- Además: semana de descarga; segundos de descanso (`settings.restTimerSeconds`, que hoy nadie usa para el timer); exportar/importar JSON; cerrar sesión.

**Settings**: `deloadActive`, `deloadsCompleted` (legacy: ya no se incrementa ni se lee), `restTimerSeconds` (default 90), `coverUrl` (sin uso).

---

## Cuestionario del plan ("Generar plan")

Ruta `/plan/cuestionario` (`pages/PlanCuestionario.jsx` → `components/plan/PlanWizard.jsx`), fuera de `Layout` (sin barra inferior). Se abre desde la tarjeta del Inicio y desde Configuración → "Editar respuestas del plan"; al terminar o salir vuelve a donde estaba. Al guardar se guardan las respuestas, se sincronizan campos del perfil y, si el objetivo principal es carrera, se genera el plan (ver "Plan de carrera").

- Una pregunta por pantalla, con el diseño, la barra de progreso y el botón volver de `BasicDataWizard`. "Salir" deja el borrador.
- Al final, "Revisá tus respuestas": todo resumido, con "Editar" en cada una. Recién ahí se guarda. Editando desde la revisión, "Volver al resumen" va a la próxima pregunta pendiente si el cambio sumó alguna.
- Arranca con las respuestas guardadas. Si hay un borrador (`plan_draft_{uid}`, se escribe desde el primer cambio), ofrece "Continuar" o "Empezar de nuevo".
- Preguntas (`respuestas.*`): `objetivoPrincipal` (9 opciones), `objetivosSecundarios` (hasta 2), plazo (`fechaObjetivo` / `horizonteSemanas`), `diasDisponibles`, `minutosPorSesion`, `tipoRutina` (cómo organiza la fuerza: cuerpo completo, dividido o me da igual; todavía no la usa nada), `nivel`, `equipamiento`, `lesiones`, `actividadesFijas`; `carrera` (4 pantallas) si el principal o un secundario es carrera; `otrasCarreras` (opcional, "¿Tenés otras carreras antes?") si el principal es carrera; `cardioPreferido` si alguno es reducir_grasa. Detalle y validaciones: `LOGICA_TECNICA.md`.
- Al guardar escribe `data/plan` y el perfil (`diasSemana`, `nivel`, `lesiones`, `lesionesYes`, `objetivo`). El `objetivo` del perfil sale de un **mapeo provisorio** (solo decide el descanso entre series) hasta que el motor cubra todos los objetivos.

## Plan de carrera

Motor puro en `utils/planEngine/` (constantes con su fuente, ritmos, factibilidad y `carrera.js`; `MOTOR_VERSION = 2`). **Apunta a terminar la carrera, sin trabajo de velocidad**: gimnasio primero y solo dos salidas, corta y larga, con distancia y un rango de ritmo cómodo; las reglas de seguridad (10 %, semanas livianas, taper, plazo mínimo) siguen por dentro. Toma las respuestas y el historial real de Running y arma el plan **semana por semana**, desde la semana actual hasta la de la carrera. **No asigna días ni elige ejercicios, y no cambia la sugerencia diaria.** Solo el objetivo principal carrera tiene motor; los objetivos secundarios todavía no modifican el plan.

- **Cuándo se genera**: al guardar el cuestionario con objetivo principal carrera, y al elegir una opción de la pantalla de plazo. Las respuestas de carrera sin plan, y los planes de otra versión del motor (`motorVersion`), se regeneran solos al abrir el Inicio o `/plan`. Al regenerar, las semanas con lunes anterior al actual se conservan tal cual; desde la semana actual se recalcula.
- **Documento** `data/plan`: el cuestionario escribe `{ version, respuestas, actualizadoEl }` y el motor `{ estado: 'generado' | 'plazo_insuficiente' | 'respuestas', motorVersion, generadoEl, factibilidad, semanas }`, cada uno con merge y solo sus campos (guardar respuestas no borra el plan y generar no borra respuestas). Sin motor para el objetivo, `estado: 'respuestas'`.
- **`factibilidad`**: `{ distancia, fechaCarrera, semanasMinimas, semanasDisponibles, largaRef, kmSemanaRef, objetivoLargaKm, fasePrevia, ritmoBase, ritmoFuente, riesgo, faltaPicoKm, picoKm, opciones: { fechaSugerida, distanciaIntermedia } | null }`.
- **`semanas`**: `[{ n, lunes, fase, tipo, etiqueta, kmObjetivo, corridas: [{ tipo, km, ritmoMin, ritmoMax, minutos?, nota?, fecha? }], gimnasio: { sesiones, enfoque, combinadas } }]`.
  - Corridas: 'corta' (45 % de la larga, 4 a 10 km, ritmo base ± 10 s), 'larga' (ritmo base + 15 a + 45 s), 'competencia', 'practica_21k' (42K: la primera larga de 21 km, con una semana liviana antes) y 'caminar_trotar' (fase previa, en minutos). Ritmo base = mediana de los últimos 60 días de Running (sin competencias), o el tiempo reciente + 60 s/km; sin datos, "a ritmo cómodo, que puedas hablar".
  - La larga sube pareja hasta el pico (3 semanas antes de la carrera), cada 4ª semana es liviana (× 0,75) y ninguna salida supera 1,10 × la más larga de los 30 días anteriores.
  - Gimnasio según los días disponibles: 2 → 1 (con la corta después) · 3 → 2 · 4 → 3 (uno con la corta) · 5 → 3 + corta · 6-7 → 3 + 2 cortas; en las últimas 8 semanas antes del taper máximo 2 ('mantenimiento'), en el taper 1 ('liviana').
  - Etiqueta: 'previa', 'liviana', 'practica_21k', 'bajamos', 'carrera' o null.
- **Plazo insuficiente** (`/plan/plazo`, sin barra inferior), en lenguaje simple: "Para llegar bien a la maratón necesitás al menos N semanas y faltan M." y tres opciones (botones): "Cambiar la fecha al DD/MM/AAAA", "Hacer una media maratón en esa fecha" (la distancia intermedia, meta "terminarla") y "Seguir igual (tu corrida más larga va a llegar a X km)". Cada opción actualiza las respuestas y regenera. "Seguir igual" guarda `respuestas.aceptaRiesgo: true`, que vale para esa fecha y esa distancia: si cambian en el cuestionario, se vuelve a preguntar.
- **Vista `/plan`** (`PlanPage` → `PlanView`, con barra inferior; solo lectura). Pensada para entenderse de un vistazo, **sin términos técnicos** (ni base, pico, taper, fase, calidad, etc.; un test lo controla):
  - Encabezado: "Tu plan · Maratón" (Media maratón, 10K, 5K), "Faltan N semanas · carrera el DD/MM/AAAA" y una barra de progreso de la semana 1 a la carrera con la posición de hoy y marcas para el 21K de práctica (si hay) y la carrera (también las carreras intermedias próximas). Debajo, el botón "Agregar carrera". Con riesgo: "Plan con poco tiempo: tu corrida más larga va a llegar a X km".
  - **Esta semana** (siempre abierta, destacada): la etiqueta (por ejemplo "Semana liviana"), "N de M hechas" y una sesión por fila con un círculo que se tilda solo con los workouts de la semana: Gimnasio ("Rutina de cuerpo completo · 6 ejercicios", o "Rutina dividida"; "+ corrida corta después" si es combinada), "Corrida corta · 5 km" / "Corrida larga · 12 km" con "entre 6:30 y 6:50 por km" (o "a ritmo cómodo, que puedas hablar"), la carrera o el 21K de práctica en lugar de la larga y "Caminar y trotar · N min". Al final: "Los demás días: descanso · N km en total".
  - **Próximas semanas**: una fila por semana ("Sem N · DD/MM", "3 gimnasio · corta 5 km · larga 12 km" y la etiqueta); al tocarla se despliega la misma lista, sin círculos.
  - **Semanas anteriores**, al final y plegadas, cada una con "N de M hechas". Abajo, "Editar respuestas del plan".
- **Carreras intermedias** (`respuestas.otrasCarreras`: `[{ id, fecha, distanciaKm, nombre }]`, por ejemplo un 10K antes de la maratón). Se cargan en el paso opcional del cuestionario "¿Tenés otras carreras antes?" (solo con objetivo principal carrera; también en la revisión) o en `/plan` con "Agregar carrera" (fecha, distancia 5K / 10K / 21K / Otra y nombre opcional; `OtraCarreraForm`). Validaciones: fecha futura, al menos 3 semanas antes de la principal, más corta que la principal (3 a 42 km), una por semana y hasta 6 próximas; las que ya pasaron quedan como historia y no se validan. Agregar o borrar una desde `/plan` guarda las respuestas y regenera desde la semana actual (las pasadas no cambian).
  - El plan se acomoda solo: la semana de la carrera es liviana y lleva la etiqueta "Carrera: 10K" (o su nombre); la carrera reemplaza a la larga si es igual o más larga, si no a una corta. Antes, la larga sube para llegar al menos a distancia ÷ 1,10 respetando el 10 %; si no da el tiempo, la carrera queda con la nota "Es más larga que lo que venís corriendo: tomala tranquila". Con 21K o más, la semana siguiente también es liviana y no hay "21K de práctica". Detalle en `LOGICA_TECNICA.md`, sección 26.
  - En pantalla: una fila más en "Esta semana" ("Carrera · 10 km", día y fecha, nombre y "Borrar carrera"), "carrera 10K" en el resumen de las próximas semanas, una marca en la barra de progreso y, en el Inicio, "Próxima: Carrera 10K · sábado DD/MM". Se tilda con una corrida de esa semana con `runType` competencia o de al menos el 80 % de la distancia.
- Reglas, constantes, fórmulas y fuentes: `LOGICA_TECNICA.md`, sección 26.

## Biblioteca de ejercicios (`data/exercises.js`)

```js
{ id: 'glut_01', name: 'Hip Thrust', muscle: 'Glúteos', group: 'Glúteo mayor',
  level: 'A',            // A compuesto pesado · B compuesto sec. · C aislado · D core
  equip: 'Barra/Mancuerna', alt: 'Puente de Glúteo', secondary: 'Isquios',
  zone,                  // solo Abdominales: 'Superior' | 'Inferior' | 'Oblicuos'
  pattern: 'empuje_cadera', unilateral: false, unit: 'reps' | 'secs',
  tipo: 'fuerza' | 'pliometria' | 'movilidad',   // por defecto 'fuerza'
  runner: false,         // true en los útiles para corredores
  cargaLumbar }          // opcional; si falta se lee como false
```

**110 ejercicios, 14 grupos** (`MUSCLE_GROUPS`, en este orden): Glúteos 12 · Isquios 8 · Cuádriceps 12 · Abductores 8 · Aductores 4 · Gemelos 8 · Espalda 7 · Pecho 5 · Hombros 5 · Tríceps 6 · Bíceps 4 · Abdominales 12 · Core & Estabilidad 8 · Movilidad 11. `STRENGTH_MUSCLE_GROUPS` es la misma lista sin "Movilidad".

- **Campos `tipo` y `runner`**: `exercises` se exporta con `tipo: 'fuerza'` y `runner: false` por defecto. `getExerciseTipo(ex)` (`utils/exerciseTipo.js`) devuelve 'fuerza' si falta el campo (ejercicios propios, datos viejos). 92 de fuerza, 7 de pliometría, 11 de movilidad.
- **Campo `cargaLumbar`** (opcional, por defecto false): `true` solo en `cua_01` Sentadilla Libre e `isq_01` Peso Muerto. Todavía no lo usa ningún cálculo; lo va a usar el plan semanal.
- **Pliometría** (`tipo: 'pliometria'`, nivel B, `pattern: 'salto'`, runner, conservan su músculo y cuentan en la recuperación): `pli_01` Pogos (saltos de tobillo) · Gemelos · secs; `pli_02` Saltos en sentadilla · Cuádriceps; `pli_03` Saltos al cajón · Cuádriceps · Cajón; `pli_04` Skater (salto lateral a una pierna) · Glúteos · unilateral; `pli_05` Zancadas con salto · Cuádriceps · unilateral; `pli_06` Bounds (zancadas saltadas largas) · Glúteos; `pli_07` Skipping · Gemelos · secs. Todos Sin equipamiento salvo `pli_03`.
- **Movilidad** (`tipo: 'movilidad'`, músculo "Movilidad", nivel C, secs, Sin equipamiento, `pattern: 'movilidad'`): `mov_01` 90/90 de cadera · `mov_02` Estiramiento de flexor de cadera en rodilla · `mov_03` Movilidad de tobillo en pared · `mov_04` Rotación torácica en cuadrupedia · `mov_05` Gato-vaca · `mov_06` Paloma · `mov_07` Estiramiento de isquios · `mov_08` Estiramiento de cuádriceps de pie · `mov_09` Estiramiento de gemelo y sóleo en pared · `mov_10` Apertura de pecho en pared · `mov_11` Estiramiento de hombro cruzado. Todos menos Gato-vaca son unilaterales y llevan "(por lado)" en el nombre.
- **Corredores** (`runner: true`, 18): nuevos `gem_05` Elevación de talones a una pierna y `gem_06` Elevación de tibial anterior (fuerza, Gemelos, nivel C, pattern gemelos); además `isq_08`, `adu_01`, `glut_04`, `glut_05`, `glut_02`, `isq_02`, `gem_02`, `gem_03`, `cor_06` y los 7 de pliometría.
- **Decisión: pliometría y movilidad no entran en las rutinas automáticas** (generador y sus bloques, ✨ Sugerencia, sugerencia diaria, rutina de regreso). Se registran a mano ("Agregar ejercicio" y "Cambiar" en FuerzaFlow) y quedan para el plan futuro. No tienen progresión (ni serie verde ni sugerencias de subir). `gem_05` y `gem_06` son de fuerza: sí entran en el generador.
- **"Movilidad" no es un músculo entrenado**: no va a `muscleGroups` del workout ni cuenta para recuperación, punto "entrenado recientemente", músculos de la semana o días sin entrenar (`isTrainedMuscle`).
- **Biblioteca**: filtro por tipo Todos / Fuerza / Pliometría / Movilidad / Corredores (`matchesTipoFilter`).
- **20 por tiempo** (`unit: 'secs'`): `cua_07`, `adu_01`, `obl_03`, `cor_01`, `cor_04`, `cor_05`, `cor_06`, `pli_01`, `pli_07` y los 11 de movilidad.
- **Alias** (`EXERCISE_ALIASES`): `glut_11`→`glut_02`, `glut_12`→`glut_05`, `hom_07`→`hom_03`, `bic_05`→`bic_02`, `isq_07`→`isq_06`, `hom_04`→`esp_07`. El historial guarda el id viejo; se traduce al leer (`utils/exerciseAliases.js` en WorkoutsContext, db.js y WorkoutDraftContext).
- **Decisiones de producto (no marcar como deuda ni como duplicados)**:
  - `abd_04` "Hip Abduction de pie con banda" y `glut_08` "Abducción con banda" son ejercicios distintos. No se fusionan.
  - `abd_02` "Abducción piernas tobilleras" y `glut_patada_lateral` "Patada lateral con tobillera" son ejercicios distintos. No se fusionan.
  - Los ids no se renombran porque están guardados en los workouts. Incluye los ids cuyo prefijo no coincide con el músculo (`isq_03` en Glúteos; `glut_08`, `glut_09`, `glut_patada_lateral` y `glut_abd_pausa` en Abductores; `obl_04` en Core & Estabilidad) y los que están fuera del esquema `xxx_NN` (`glut_reverse_frog`, `glut_patada_lateral`, `glut_abd_pausa`, `hiperextensiones`, `landmine-rdl`, `cruces-polea`, `plancha-arrastre-mancuerna`).
  - "Reverse Frog" (`glut_reverse_frog`) y "Abducción con pausa" (`glut_abd_pausa`) siguen en el catálogo. Ya no se borran los ejercicios propios con esos nombres.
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

`generateRoutine({ muscles, blocks?, count, equip, workouts, regenerate, neverIds?, patternsByMuscle?, referenceDate? })`, usado por `GeneradorTab`, el modo Generador de `FuerzaFlow`, la sugerencia diaria y la rutina de regreso.
- Solo usa ejercicios de tipo 'fuerza' (pool filtrado al importar el catálogo). "Movilidad" no se ofrece como músculo ni se genera.
- Principal (nivel A/B) por historial de 56 días; accesorios al azar al regenerar.
- Nunca repite `pattern` consecutivo ni encadena dos unilaterales de tren inferior; compuestos antes que aislados; core al final.
- Reparto de `count` por bloque: `floor(count/bloques)` + resto a los primeros.
- Grupos (`MUSCLE_BLOCKS`): Piernas · Tracción · Empuje · Brazos, plantillas de 6 huecos por patrón.
- Cantidad 3–6 sin grupos, 3–8 con grupos; por defecto 4.
- Equipamiento: "Máquinas" o "Solo básico". "Máquinas" es solo la etiqueta: el valor interno sigue siendo `'Gym completo'` (`EQUIP_OPTIONS` en `routineGenerator.js`, todo el catálogo). **Se elige en cada pantalla; no usa `profile.equipamiento`.**
  - "Solo básico" (`isBasicEquip`): palabras básicas (por palabra, singular y plural, sin acentos) sin (cualquier "Sin ..."), mancuerna, banda, tobillera, banco, step, escalón, cajón, kettlebell, fitball y pared; "Banco romano" no es básico. Con opciones separadas por "/" o "," alcanza con una básica; dentro de una opción, las partes unidas con "+" tienen que ser todas básicas ("Banco + Mancuernas" sí, "Banco + Barra" no). Pasan 70 de los 92 de fuerza.
- Aviso de rutina incompleta con `generateRoutineDetailed` + `routineNotices`.
- Nombre de la rutina generada: `nombreSesion` de los ejercicios generados (ver "Nombre de los entrenamientos de fuerza"). Reemplaza al viejo "Generada: …" (`generatorRoutineName`, borrado). Las pre-armadas y las rutinas que la persona ya guardó con nombre no cambian.
- Punto ámbar "entrenado recientemente": 72 h en GeneradorTab, 48 h en FuerzaFlow.
- **✨ Sugerencia** (modo libre de FuerzaFlow, `suggestNextExercise`): recomienda un ejercicio a agregar con la misma lógica de patrón/historial.

---

## Nombre de los entrenamientos de fuerza (`utils/sessionName.js`)

`nombreSesion(exercises)` titula un entrenamiento de fuerza (o una rutina generada) por sus músculos, por ejemplo "Glúteos y Espalda". Se calcula al mostrar: no se guarda ni se migra nada en Firestore.
- Series por músculo: músculo = `originalMuscle ?? muscle`; cada ejercicio suma sus series (sin series cargadas, como una rutina recién generada, suma 1). Movilidad no cuenta.
- Abajo = Glúteos, Isquios, Cuádriceps, Abductores, Aductores, Gemelos · Arriba = Espalda, Pecho, Hombros, Tríceps, Bíceps · Core = Abdominales, Core & Estabilidad.
- Nombre: "[abajo con más series] y [arriba con más series]". Sin arriba, los dos de abajo; sin abajo, los dos de arriba; un solo músculo, ese solo. Core solo aparece si no hay ningún otro músculo.
- Empates: el que va primero en `MUSCLE_GROUPS`. Sin ejercicios válidos: "Fuerza".
- Dónde se usa: título de la tarjeta del historial y de "Últimas sesiones" de Progreso (`SessionCard`; el subtítulo con la lista de músculos no cambia), "Último entrenamiento" y detalle del día (`WeekCalendar`) en Inicio, el aviso "¿Continuás donde lo dejaste?", el resumen post-guardado (`WorkoutSummary`) y el nombre de la rutina del generador. "Fuerza" como categoría (gráficos, porcentajes por tipo, colores, filtros, `PeriodResume`, `StrengthCard`) no cambia.

---

## Flujo de registro (WorkoutWizard)

1. **Tipo**: Fuerza / Cardio / Clase.
2. **Detalle**: FuerzaFlow / CardioFlow / ClaseFlow.
3. **Sensación**: cansancio general 1-10 opcional, nota y (solo fuerza) "Duración (min)" precargada del cronómetro (si marcó 5 min–4 h y la fecha es hoy).

- **Al guardar**: `saveWorkout` con ID fijo (tope 8 s; si no confirma, queda en la cola offline con el mismo ID). Después muestra `WorkoutSummary` (en fuerza, con el nombre de `nombreSesion` arriba de ejercicios y series).
- **Entrenamiento en curso**: `workout_in_progress_{uid}` + `data/workoutInProgress` (debounce 5 s). Al reabrir, Inicio ofrece continuar si tiene contenido real y menos de 7 días.
- **Header fijo** durante la sesión con fecha, cronómetro y Cancelar.
- **Navegación con estado**: `/registro` con `location.state = { type, routineId }` precarga tipo y rutina.

### FuerzaFlow
- **Modos**: pre-armada (builtin o propia), libre (elige músculos; `intercalateExercises` alterna inferior/superior, core al final) y generador inline.
- **`buildEntry(ex)`**: arma `{ exerciseId, name, muscle, originalMuscle, unit, sets }` con la última sesión real de ese ejercicio. Sin historial: 3 series de 10 reps (A/B) o 12 (C/D), o 30 s si es por tiempo.
- **Precarga = última sesión real tal cual** (mismas series, pesos y reps). Las sesiones viejas con series `isExtra` se precargan completas; la marca se ignora.
- **Serie de progreso** (serie verde): cuando corresponde progresar, la sugerencia se aplica sobre UNA serie que ya existe, la que indica `getProgressionAdvice` (`setIndex`); nunca se agrega una fila.
  - Las series de aproximación (las del principio con peso ≤ 80 % del más alto) no cuentan ni reciben sugerencia.
  - Series de trabajo con el mismo peso: doble progresión (2 sesiones con el promedio en el techo + bono por salto; 1 en modo regreso) → la última serie.
  - Escalera en curso (ej. 23·23·25): si todas las series del peso más alto llegaron al mínimo del rango, se sube a ese peso la última serie más liviana (alcanza 1 sesión).
  - Peso corporal y segundos: "+ reps" / "+ seg" (y "+ peso" donde ya existía) sobre la última serie.
  - La serie verde muestra "+ peso" y "+ reps": tocar una aplica sus valores; sin tocarla, queda (y se guarda) con lo precargado. Editarla a mano también vale. Borrarla la borra como a cualquier otra (la sugerencia no pasa a otra serie).
  - Nunca sugiere menos peso que el de la serie que se progresa.
- **"+ Serie"**: agrega una serie común, copia de la última (mismo peso y reps). No se escribe más `isExtra`.
- **Alternativa** (toggle original ↔ alt con `originalExerciseId`), **Cambiar** (filtra por `originalMuscle`), **Agregar ejercicio** y **crear ejercicio propio** (`custom_…`, nivel C).
- **Descanso**: `InlineRestTimer` dentro de cada ExerciseCard. Duración por defecto `getRestTimer(profile.objetivo)`, editable por ejercicio (`restSecs`).
- **Semana de descarga activa**: línea de referencia "probá con ~X kg" (peso × 0.65). No cambia la precarga.

---

## Inicio (`pages/Inicio.jsx`)

Orden de arriba hacia abajo:
1. **HeroPortada** (120 px).
2. Banner "Semana de descarga activa" (si `settings.deloadActive`).
3. **StatsCards**: 2 tarjetas de 140 px. La primera es "Esta semana", un anillo de días entrenados que se llena con `diasSemana`; la segunda es "Racha semanal" (FlipCard; frente: "Racha semanal" + 🔥 con el número, sin texto debajo; dorso "Tus mejores rachas", donde se ve el récord).
4. Banner de los lunes "Entrenaste el sábado…" (si hubo entrenamiento real el sábado; una vez por semana).
5. **PlanCard** (una fila, `mx-4`, dentro de un `mb-2`; `estadoTarjetaPlan`):
   - Sin respuestas: "Generar plan" + "Contanos tu objetivo y armamos tu semana" → cuestionario.
   - Objetivo principal sin motor: "El plan para este objetivo llega pronto" + el objetivo + "Editar respuestas" → cuestionario.
   - Plan de carrera generado: "Semana X de Y · Fase" + "N km · larga X km · 2 fuerza" + "Ver plan" → `/plan`. Con riesgo, un punto coral discreto.
   - Plazo insuficiente: "Revisá el plazo de tu plan" → `/plan/plazo`. Carrera aún sin generar: "Tu plan está en preparación". Carrera pasada: "Tu plan terminó".
6. **FraseDiariaCard**: frase pre o post entrenamiento del día.
7. **WeekCalendar**: tira lunes–domingo.
8. **LastAndSuggestion**: último entrenamiento (fuerza con `nombreSesion`, una línea con truncate) + **DailySuggestionCard**.

Avisos/modales (`homeNotices.js`, uno por vez, cada uno una vez por carga de la app), en este orden de prioridad:
1. Borrador en curso.
2. Racha cortada.
3. Inactividad: 14+ días sin entrenamiento real; pregunta el motivo y lo guarda en `profile.inactividad`.
4. Resumen semanal: los lunes, sobre la semana pasada.

El historial se recarga al volver la app a primer plano y al cambiar el día (chequeo cada 60 s).

---

## Sugerencia diaria (`utils/dailySuggestion.js` → `computeDailySuggestion`)

Pura, sobre el historial en memoria. Orden:
1. Ya entrenó hoy → `trained_today`.
2. **Rutina de regreso**: 15+ días sin un workout `fuerza` → tarjeta "🔁 Rutina de regreso" (se oculta por el día con "Hoy no").
3. **Descanso**: ya hizo `diasSemana` (default 3) días distintos de lunes a ayer, o 3 días seguidos.
4. **Cardio**: esta semana 0 cardio y 2+ fuerza, o 1 cardio y es viernes o sábado (clase cuenta como cardio).
5. **Fuerza**: 2 músculos foco entre `LOWER = [Glúteos, Isquios, Cuádriceps]` y `UPPER = [Espalda, Pecho, Hombros]`. Excluye los de ayer/anteayer y prioriza el menor volumen semanal y luego más días sin entrenarlo (tope 14). Si una rutina pre-armada coincide exacto, la sugiere; si no, genera ≥ 5 ejercicios con `equip: 'Gym completo'`.

Caché por día en `daily_suggestion_{uid}`. Con cardio o descanso, el botón "Rutina de Fuerza" muestra una alternativa (`computeStrengthAlternative`, caché `daily_strength_alt_{uid}`).

**La sugerencia diaria no usa el plan**: el plan de carrera dice cuánto correr cada semana, pero nada ubica las sesiones en días concretos; la sugerencia se recalcula cada día desde el historial.

---

## Racha

- **Racha semanal** (`computeStreak` en `utils/streak.js`, vía `useStreak`): cuenta semanas lunes–domingo con 3+ días distintos de entrenamiento real (`REAL_WORKOUT_TYPES`: fuerza, cardio, clase, tabata).
  - Las semanas de 1-2 días son neutras.
  - La primera semana vacía sin justificar la corta. `semanasJustificadas` (legacy) puede volver neutras hasta 3 semanas vacías por bloque.
  - Devuelve `{ current, record, history, currentInicio, currentFin }`. La usan Inicio, Progreso y el aviso de racha cortada.
- **Semanas 3+ en total** (`computeWeeklyStreak3Plus`, progressStats): total histórico, no consecutivo. Se muestra en el dorso de la tarjeta de Inicio.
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
| `daily_suggestion_{uid}` | Sugerencia diaria cacheada |
| `daily_strength_alt_{uid}` | Alternativa de fuerza cacheada |
| `regreso_dismissed_{uid}` | "Hoy no" de la rutina de regreso |
| `weekly_summary_{lunes}` | Resumen semanal ya mostrado |
| `saturday_banner_{lunes}` | Banner de sábado ya mostrado |
| `post_frase_{fecha}` | Frase del día |
| `plan_draft_{uid}` | Borrador del cuestionario del plan (`{ step, respuestas, savedAt }`) |
| `plan_cache_{uid}` | Último `data/plan` leído, guardado o generado (tarjeta del Inicio y `/plan` al instante) |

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

- **Asignación de días y ejercicios del plan**: el plan de carrera da corridas (corta y larga) y sesiones de gimnasio por semana, pero no los ubica en días ni elige ejercicios. Las actividades fijas todavía no se cuentan.
- **Sugerencia diaria desde el plan**: sigue calculándose solo desde el historial.
- **Plan para los demás objetivos** (fuerza, masa, reducir grasa, etc.): solo carrera tiene motor. Los objetivos secundarios tampoco modifican el plan de carrera.
- **Ubicación del cardio en la semana** y reglas de frecuencia por músculo/objetivo: no existen (solo la regla de balance de la sugerencia diaria).
- **Filtrar por equipamiento**: el cuestionario guarda `respuestas.equipamiento`, pero ningún generador ni sugerencia lo usa todavía.
- **Uso de `fechaNacimiento`, `pesoKg` y `alturaCm`**: se piden y se guardan, pero ningún cálculo los usa todavía.
- **Series y reps por objetivo** (`OBJETIVO_PARAMS.sets/reps`): no se aplican; solo el descanso.
- **Favoritos y "nunca"**: no hay UI para marcarlos (la lista `never` se lee pero no se puede editar).
- **`settings.restTimerSeconds`**: se edita en Configuración pero el timer usa el objetivo.
- **Esfuerzo por ejercicio**: en fuerza solo existe el cansancio general de la sesión. Cardio y clase tienen además el esfuerzo de la sesión (`rpe`), que todavía no usa ningún cálculo.
- **Técnica de carrera** (drills de running): no hay ejercicios ni categoría.
- **Plan con pliometría, movilidad y corredores**: los ejercicios existen (ver Biblioteca), pero solo se registran a mano.
