Última actualización: 2026-12-14 · commit b5a0da9

# Contexto técnico — My Workout

Describe la app tal como está en el código, para que cualquier instancia de Claude Code pueda retomar el trabajo sin explicaciones adicionales. Reglas, fórmulas y umbrales en detalle: `LOGICA_TECNICA.md`. Lo que **no** existe está en "Pendiente / no implementado", al final.

---

## Qué hace la app

PWA móvil de registro de entrenamientos personales (React 18 + Vite 5 + Tailwind + Firebase 10: Auth con Google y Firestore con caché persistente; hosting en Firebase, proyecto `my-workout-ro`). El usuario puede:
- Registrar sesiones de **Fuerza** (ejercicios, series, reps/segundos, peso), **Cardio** y **Clase**.
- Ver sugerencias de **progresión de carga** por ejercicio (doble progresión).
- Ver una **sugerencia diaria** de qué entrenar, calculada solo a partir del historial (no hay plan semanal).
- Consultar su **historial** (calendario mensual + lista de sesiones) y su **progreso** (una pantalla con scroll + detalle de running).
- Desbloquear **logros** y ver **medallas semanales**.
- Usar una **biblioteca de ejercicios** (90), **5 rutinas pre-armadas**, un **generador de rutinas**, rutinas propias y ejercicios propios.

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
      WorkoutSummary.jsx       # Pantalla de celebración post-guardado (se cierra sola a los 8 s)
    rutinas/
      RutinasPage.jsx          # Tabs: Pre-armadas · Biblioteca · Generador
      PreArmadasTab.jsx        # Rutinas builtin + propias
      BibliotecaTab.jsx        # Catálogo con historial por ejercicio
      GeneradorTab.jsx         # Generador por patrón (routineGenerator.js)
    inicio/
      HeroPortada.jsx          # Saludo con fondo degradado (120 px); ícono a Configuración
      Logros.jsx               # Medallas semanales (compact) + vitrina de logros; dispara runAchievementCheck
      WeekCalendar.jsx         # Tira de 7 días; tocar un día abre su detalle
    progreso/                  # Ver "Pantalla Progreso"
      ProgresoPage, ProgressUI, NumbersGrid, ConstanciaSection, ConstanciaChart, EvolutionCards,
      SinceStart, AchievementsCard, PeriodResume, RecentSessions, StrengthCard, ExerciseProgress,
      BodyBlock, FatigueChart, StreakSection, StreakHistory, WeeklyStreakCard,
      RunningPage, RunningCharts, KmBarsChart, PeriodSelector
    historial/
      HistorialPage.jsx · MonthCalendar.jsx · SessionList.jsx
    icons/WorkoutIcons.jsx     # Íconos por tipo de workout (WorkoutIcon)
    ui/
      Button.jsx · Card.jsx · FlipCard.jsx · Modal.jsx     # (no existe RestTimer.jsx)
    layout/
      Layout.jsx               # Shell: <main> con pb-24 + BottomNav
      BottomNav.jsx            # Inicio · Biblioteca · [+] · Historial · Progreso
    auth/AuthScreen.jsx        # Login con Google
    onboarding/Onboarding.jsx  # 10 pasos
    configuracion/ConfigPage.jsx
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

  services/
    db.js                      # Todas las operaciones Firestore
    auth.js                    # Google sign-in

  data/
    exercises.js               # 90 ejercicios, MUSCLE_GROUPS, EXERCISE_ALIASES, canonicalExerciseId
    routines.js                # 5 rutinas pre-armadas
    frases.js                  # FRASES_PRE / FRASES_POST

  utils/
    progression.js             # OBJETIVO_PARAMS, REP_RANGES, getRestTimer, getProgressionAdvice, Epley, bono por salto
    weights.js                 # STANDARD_WEIGHTS, getNextWeight, floorWeight, applyDeloadMultiplier
    progressSet.js             # Serie de progreso (fila verde), precarga sin extras, limpieza al guardar
    routineGenerator.js        # generateRoutine / generateRoutineDetailed / routineNotices, MUSCLE_BLOCKS
    dailySuggestion.js         # computeDailySuggestion + alternativa de fuerza
    returnRoutine.js           # Rutina de regreso (15+ días sin fuerza)
    reentry.js                 # Modo regreso por ejercicio (parate 14+ días)
    inactivity.js              # getInactivityInfo(profile)
    streak.js                  # REAL_WORKOUT_TYPES, computeStreak
    streakView.js              # listStreaks, mensajes, getCutNotice
    homeNotices.js             # Cola de avisos de Inicio
    achievements.js            # ACHIEVEMENTS_META (34), runAchievementCheck
    prUtils.js                 # detectPRs (resumen post-guardado, medallas, historial)
    progressStats.js           # Récords, cansancio (getFatigueStatus), objetivo semanal, semanas 3+
    progressView.js · progressOverview.js · viewPeriod.js · delta.js · strengthProgress.js
    running.js                 # Running: carreras válidas, ritmo, récords, conclusión
    historyView.js             # Lista de sesiones, agrupación por mes, marca de PR
    cardio.js                  # Tiempo/ritmo/velocidad de cardio
    exerciseAliases.js         # Traducción de ids viejos a canónicos al leer
    exerciseUnit.js            # getExerciseUnit: 'reps' | 'secs'
    sessionDuration.js         # Duración real de la sesión de fuerza
    optionalFields.js          # Fatiga / duración sin cargar → null
    workoutSave.js · draftQueue.js · draftResolution.js · workoutCache.js · withTimeout.js
    profileLoad.js             # Estados de carga del perfil + screenFor
    workoutTypes.js            # TYPE_COLORS y etiquetas por tipo
    dates.js · weeks.js · format.js · genero.js
```

---

## Firestore — estructura de datos

```
users/{uid}/
  data/profile           → perfil (ver tabla de campos)
  data/settings          → { deloadActive, deloadsCompleted, restTimerSeconds, coverUrl }
  data/achievements      → { [key]: { unlocked: true, at: Timestamp, detail } }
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
    sets: [{ reps, weight, isExtra? }]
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
  createdAt }
```
Los cardios viejos sin `durationSeconds`/`paceSecondsPerKm` se leen con `getEffectiveDurationSeconds` / `getEffectivePaceSecondsPerKm` (`utils/cardio.js`). Para Bici se muestra velocidad (km/h) en vez de ritmo. El único dato de esfuerzo es el `fatigue` general.

### Workout de Clase
```js
{ type: 'clase', date, fatigue, notes, deload, muscleGroups: [],
  clase,     // Strong | HIIT | Funcional | Hyrox | Crossfit | texto libre ("otra")
  duracion,  // minutos o null
  createdAt }
```

Fatiga y duraciones son opcionales: sin cargar se guardan `null` y ningún cálculo las cuenta como 0. Workouts anteriores al 30-11-2026 pueden tener `fatigue: 5` / `duracion: 60` puestos por defecto; no se distinguen ni se migraron. `type: 'tabata'` existe solo en datos históricos (la app ya no los crea) y se sigue leyendo como entrenamiento real.

---

## Perfil — onboarding, campos y quién los lee

**Onboarding** (`components/onboarding/Onboarding.jsx`, 10 pasos; guarda todo junto con `completeOnboarding`, que agrega `onboardingDone: true` y no pisa un perfil ya completo):

| # | Pregunta | Campo | Valores guardados |
|---|---|---|---|
| 1 | ¿Cómo querés que te llame la app? | `genero` | `femenino` / `masculino` / `otro` |
| 2 | ¿Cómo te llamás? | `name` | texto |
| 3 | ¿Cuáles son tus objetivos? | `objectives` (+ `objetivo`) | claves `fuerza`, `masa`, `tonificar`, `resistencia`, `bienestar`; `objetivo` = **etiqueta** del de mayor prioridad (fuerza > masa > tonificar > resistencia > bienestar) |
| 4 | ¿Cuánto tiempo llevás entrenando de forma regular? | `nivel` | `principiante` / `intermedio` / `avanzado` (<6 m, 6 m–2 a, >2 a) |
| 5 | ¿Cuántos días por semana? | `diasSemana` | 2–6 (inicial 4) |
| 6 | ¿Qué tipos de entrenamiento preferís? | `tiposPreferidos` | `Fuerza`, `Cardio`, `Clases`, `Mixto` |
| 7 | ¿Cómo organizás tus sesiones de fuerza? | `tipoRutina` | `fullbody` / `split` |
| 8 | ¿Cuántas sesiones de fuerza por semana? | `sesionesFuerzaObjetivo` | 2–5 (inicial 3) |
| 9 | ¿Tenés lesiones o limitaciones? | `lesionesYes` + `lesiones` | No → `'Ninguna'`; Sí → texto |
| 10 | ¿Con qué equipamiento contás? | `equipamiento` | `Gym completo` / `Solo mancuernas y bandas` / `Sin equipamiento` |

Otros campos del perfil: `onboardingDone`, `inactividad` (último parate respondido), `ultimoCorteVisto`, `semanasJustificadas` (solo lectura, legacy), `pausa` (legacy, nadie lo lee).

| Campo | Quién lo lee |
|---|---|
| `name`, `genero` | Saludos y textos (HeroPortada, Logros, AchievementsCard, ProgresoPage, `genero.js`) |
| `objetivo` | `FuerzaFlow` → `getRestTimer(objetivo)` = descanso por defecto entre series |
| `objectives` | **Nadie.** Configuración lo reescribe (ver Deuda técnica) |
| `nivel` | Solo `returnRoutine.js` (+5 % de reducción si empieza con "principiante") |
| `diasSemana` | Sugerencia diaria (descanso), objetivo semanal de Inicio/Progreso, medallas y logro `semanaPerfecta` |
| `lesiones` / `lesionesYes` | `FuerzaFlow`: aviso en cada ejercicio si `lesionesYes` |
| `tipoRutina` | Solo `getTrainedMusclesRecovery` (useWorkouts), que nadie llama |
| `tiposPreferidos`, `sesionesFuerzaObjetivo`, `equipamiento` | Nadie usa estos valores (los dos últimos solo se muestran/editan en Configuración) |
| `inactividad` | Inicio (aviso), `reentry.js`, `returnRoutine.js` |
| `ultimoCorteVisto` | Aviso de racha cortada |
| `semanasJustificadas` | `computeStreak` |

**Configuración** (`ConfigPage.jsx`) edita: nombre, objetivo (lista de etiquetas), nivel (lista distinta a la del onboarding), días, sesiones de fuerza, tipo de rutina, equipamiento, género y lesiones; semana de descarga; segundos de descanso (`settings.restTimerSeconds`, que hoy nadie usa para el timer); exportar/importar JSON; cerrar sesión.

**Settings**: `deloadActive`, `deloadsCompleted` (sube al desactivar la descarga; logro `guerreraDescanso`), `restTimerSeconds` (default 90), `coverUrl` (sin uso).

---

## Biblioteca de ejercicios (`data/exercises.js`)

```js
{ id: 'glut_01', name: 'Hip Thrust', muscle: 'Glúteos', group: 'Glúteo mayor',
  level: 'A',            // A compuesto pesado · B compuesto sec. · C aislado · D core
  equip: 'Barra/Mancuerna', alt: 'Puente de Glúteo', secondary: 'Isquios',
  zone,                  // solo Abdominales: 'Superior' | 'Inferior' | 'Oblicuos'
  pattern: 'empuje_cadera', unilateral: false, unit: 'reps' | 'secs' }
```

**90 ejercicios, 13 músculos** (`MUSCLE_GROUPS`, en este orden): Glúteos 10 · Isquios 8 · Cuádriceps 9 · Abductores 8 · Aductores 4 · Gemelos 4 · Espalda 7 · Pecho 5 · Hombros 5 · Tríceps 6 · Bíceps 4 · Abdominales 12 · Core & Estabilidad 8.

- **7 por tiempo** (`unit: 'secs'`): `cua_07`, `adu_01`, `obl_03`, `cor_01`, `cor_04`, `cor_05`, `cor_06`.
- No hay categoría de movilidad ni pliometría.
- **Alias** (`EXERCISE_ALIASES`): `glut_11`→`glut_02`, `glut_12`→`glut_05`, `hom_07`→`hom_03`, `bic_05`→`bic_02`, `isq_07`→`isq_06`, `hom_04`→`esp_07`. El historial guarda el id viejo; se traduce al leer (`utils/exerciseAliases.js` en WorkoutsContext, db.js y WorkoutDraftContext).
- Ids cuyo prefijo no coincide con el músculo actual: `isq_03` (Glúteos), `glut_08`, `glut_09`, `glut_patada_lateral`, `glut_abd_pausa` (Abductores), `obl_04` (Core & Estabilidad). No cambiar ids: están guardados en workouts.
- `exDisplayName(e)` (FuerzaFlow, BibliotecaTab) agrega la zona: "Crunch (Superior)".
- Los ejercicios propios (`customExercises`) no tienen `pattern`: el generador no los usa.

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
- Principal (nivel A/B) por historial de 56 días; accesorios al azar al regenerar.
- Nunca repite `pattern` consecutivo ni encadena dos unilaterales de tren inferior; compuestos antes que aislados; core al final.
- Reparto de `count` por bloque: `floor(count/bloques)` + resto a los primeros.
- Grupos (`MUSCLE_BLOCKS`): Piernas · Tracción · Empuje · Brazos, plantillas de 6 huecos por patrón.
- Cantidad 3–6 sin grupos, 3–8 con grupos; por defecto 4.
- Equipamiento: `Gym completo` o `Solo básico` (`isBasicEquip`, 63 de 90). **Se elige en cada pantalla; no usa `profile.equipamiento`.**
- Aviso de rutina incompleta con `generateRoutineDetailed` + `routineNotices`.
- Punto ámbar "entrenado recientemente": 72 h en GeneradorTab, 48 h en FuerzaFlow.
- **✨ Sugerencia** (modo libre de FuerzaFlow, `suggestNextExercise`): recomienda un ejercicio a agregar con la misma lógica de patrón/historial.

---

## Flujo de registro (WorkoutWizard)

1. **Tipo**: Fuerza / Cardio / Clase.
2. **Detalle**: FuerzaFlow / CardioFlow / ClaseFlow.
3. **Sensación**: cansancio general 1-10 opcional, nota y (solo fuerza) "Duración (min)" precargada del cronómetro (si marcó 5 min–4 h y la fecha es hoy).

- **Al guardar**: `saveWorkout` con ID fijo (tope 8 s; si no confirma, queda en la cola offline con el mismo ID). Después muestra `WorkoutSummary` y corre `runAchievementCheck`.
- **Entrenamiento en curso**: `workout_in_progress_{uid}` + `data/workoutInProgress` (debounce 5 s). Al reabrir, Inicio ofrece continuar si tiene contenido real y menos de 7 días.
- **Header fijo** durante la sesión con fecha, cronómetro y Cancelar.
- **Navegación con estado**: `/registro` con `location.state = { type, routineId }` precarga tipo y rutina.

### FuerzaFlow
- **Modos**: pre-armada (builtin o propia), libre (elige músculos; `intercalateExercises` alterna inferior/superior, core al final) y generador inline.
- **`buildEntry(ex)`**: arma `{ exerciseId, name, muscle, originalMuscle, unit, sets }` con la última sesión real de ese ejercicio. Sin historial: 3 series de 10 reps (A/B) o 12 (C/D), o 30 s si es por tiempo.
- **Precarga = última sesión real tal cual**, salvo las series `isExtra`: se precarga solo la cantidad base.
- **Serie de progreso** (fila verde, `progressSet.js`): opciones [+ peso | + reps] cuando corresponde progresar. Nunca sugiere menos peso que la última serie.
- **Alternativa** (toggle original ↔ alt con `originalExerciseId`), **Cambiar** (filtra por `originalMuscle`), **Agregar ejercicio** y **crear ejercicio propio** (`custom_…`, nivel C).
- **Descanso**: `InlineRestTimer` dentro de cada ExerciseCard. Duración por defecto `getRestTimer(profile.objetivo)`, editable por ejercicio (`restSecs`).
- **Semana de descarga activa**: línea de referencia "probá con ~X kg" (peso × 0.65). No cambia la precarga.
- **Lesiones**: aviso si `profile.lesionesYes`.

---

## Inicio (`pages/Inicio.jsx`)

Orden de arriba hacia abajo:
1. **HeroPortada** (120 px).
2. Banner "Semana de descarga activa" (si `settings.deloadActive`).
3. **StatsCards**: 2 tarjetas de 140 px. La primera es "Esta semana", un anillo de días entrenados que se llena con `diasSemana`; la segunda es "Racha semanal" (FlipCard, dorso "Tus mejores rachas").
4. Banner de los lunes "Entrenaste el sábado…" (si hubo entrenamiento real el sábado; una vez por semana).
5. **FraseDiariaCard**: frase pre o post entrenamiento del día.
6. **WeekCalendar**: tira lunes–domingo.
7. **LastAndSuggestion**: último entrenamiento + **DailySuggestionCard**.
8. **Logros** (compact): las **4 medallas semanales** de esta semana y acceso a la vitrina.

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

**No hay plan semanal**: nada planifica la semana ni ubica cardio en días concretos; cada día se recalcula desde el historial.

---

## Racha, logros y medallas

- **Racha semanal** (`computeStreak` en `utils/streak.js`, vía `useStreak`): cuenta semanas lunes–domingo con 3+ días distintos de entrenamiento real (`REAL_WORKOUT_TYPES`: fuerza, cardio, clase, tabata).
  - Las semanas de 1-2 días son neutras.
  - La primera semana vacía sin justificar la corta. `semanasJustificadas` (legacy) puede volver neutras hasta 3 semanas vacías por bloque.
  - Devuelve `{ current, record, history, currentInicio, currentFin }`. La usan Inicio, Progreso y el aviso de racha cortada.
- **Semanas 3+ en total** (`computeWeeklyStreak3Plus`, progressStats): total histórico, no consecutivo. Se muestra en el dorso de la tarjeta de Inicio.
- **Logros** (`utils/achievements.js`): 34 en `ACHIEVEMENTS_META`.
  - `runAchievementCheck` corre al montar `Logros` (Inicio) y después de cada guardado.
  - Graba solo los que no estaban desbloqueados. `hamburguesaMerecida` puede volver a ganarse cada 2 semanas.
  - Vitrina en modal con FlipCards.
- **Medallas semanales** (`computeWeeklyMedals` en Logros.jsx): 4 de un pool de 12 (`w_*`), calculadas en vivo para la semana actual, sin guardar.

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
  6. **Logros** (último logro).
  7. **Rachas** (tarjeta + ranking con podio).
  8. **Resumen del período**: su "Mejoraste en N ejercicios" usa el mismo conteo que la tarjeta Fuerza.
  9. **Últimas 5 sesiones**.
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

`screenFor` en `utils/profileLoad.js`. `updateProfile` es optimista y escribe con `setDoc` merge.

---

## Fechas — convención

Fechas de workouts: strings `'YYYY-MM-DD'` en hora local, comparadas como strings. `getTodayLocal()` / `dateToLocal()` (`utils/dates.js`); semanas lunes–domingo (`getWeekStartLocal`, `utils/weeks.js`).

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

- **Plan semanal**: no existe ni se genera los lunes. Solo hay sugerencia diaria calculada desde el historial.
- **Ubicación del cardio en la semana** y reglas de frecuencia por músculo/objetivo: no existen (solo la regla de balance de la sugerencia diaria).
- **Filtrar por `profile.equipamiento`**: el onboarding dice "Filtramos ejercicios según esto", pero ningún generador ni sugerencia lo usa.
- **Uso de `tiposPreferidos`, `sesionesFuerzaObjetivo`, `tipoRutina`, `objectives`**: se guardan pero no influyen en nada.
- **Series y reps por objetivo** (`OBJETIVO_PARAMS.sets/reps`): no se aplican; solo el descanso.
- **Favoritos y "nunca"**: no hay UI para marcarlos (la lista `never` se lee pero no se puede editar).
- **`settings.restTimerSeconds`**: se edita en Configuración pero el timer usa el objetivo.
- **Esfuerzo por ejercicio o por actividad de cardio**: solo existe el cansancio general de la sesión.
- **Movilidad / pliometría / running con técnica**: no hay ejercicios ni categorías.
