# Contexto técnico — My Workout

Este documento describe la app completa para que cualquier instancia de Claude Code pueda retomar el trabajo sin explicaciones adicionales.

---

## Qué hace la app

PWA de registro de entrenamientos personales para uso móvil. El usuario puede:
- Registrar sesiones de **Fuerza** (ejercicios, series, reps, peso), **Cardio** y **Clase**
- Seguir un sistema de **progresión de carga** adaptado a su objetivo
- Ver **sugerencias diarias** de qué entrenar
- Consultar su **historial** (pestaña Historial: calendario mensual y sesiones por mes) y sus gráficos de **progreso**
- Desbloquear **logros** automáticamente
- Usar una **biblioteca de ejercicios** y **rutinas pre-armadas**
- Crear rutinas personalizadas y ejercicios propios

---

## Arquitectura de archivos

```
src/
  App.jsx                      # Raíz: routing, providers, splash screen
  firebase.js                  # Inicialización Firebase (auth + firestore)
  main.jsx                     # Entry point React

  pages/
    Inicio.jsx                 # Home: hero, sugerencia diaria, últimos entrenamientos, logros, frase
    Registro.jsx               # Wrapper de WorkoutWizard (lee location.state)
    Rutinas.jsx                # Página de rutinas (tabs: Pre-armadas, Generador, Biblioteca)
    Historial.jsx              # Pestaña Historial: wrapper de components/historial/HistorialPage.jsx
    Progreso.jsx               # Página de progreso (análisis)
    ProgresoRunning.jsx        # Pantalla /progreso/running: wrapper de components/progreso/RunningPage.jsx

  components/
    registro/
      WorkoutWizard.jsx        # Flujo de 3 pasos: tipo → detalle → sensación → guardar
      FuerzaFlow.jsx           # Detalle de sesión de fuerza (corazón de la app)
      CardioFlow.jsx           # Detalle de sesión de cardio (tiempo h:m:s, ritmo/velocidad calculados)
      ClaseFlow.jsx            # Detalle de sesión de clase
      WorkoutSummary.jsx       # Pantalla de celebración post-guardado

    rutinas/
      PreArmadasTab.jsx        # Listado y uso de rutinas (builtin + custom)
      GeneradorTab.jsx         # Generador de rutinas por patrón de movimiento (routineGenerator.js)
      BibliotecaTab.jsx        # Biblioteca de ejercicios con historial

    inicio/
      HeroPortada.jsx          # Hero con saludo y foto de portada
      Logros.jsx               # Sistema de logros (compact en home, vitrina completa)
      WeekCalendar.jsx         # Calendario semanal — tocar un día con check abre el detalle (solo lectura) de ese día

    progreso/                  # Pantalla Progreso: solo análisis (ver sección "Pantalla Progreso")
      ProgresoPage.jsx         # Una sola pantalla con scroll: encabezado, selector de período y los bloques
      ProgressUI.jsx           # ProgressCard (Card + borde) y SectionTitle compartidos por todos los bloques (también los usa Historial)
      ConstanciaBlock.jsx      # Bloque protagonista: mes vs. mes anterior, racha, gráfico de barras por período
      StrengthBlock.jsx        # "Más fuerte que antes": ranking de progreso de peso; abre ExerciseProgress en un Modal
      RunningBlock.jsx         # "Tu running": km del período, carreras, ritmo, tendencia y mini gráfico; abre /progreso/running
      RunningPage.jsx          # Pantalla de detalle de running (RunningPage = contenedor, RunningView = presentación)
      RunningCharts.jsx        # Gráficos de ritmo (eje Y invertido + media móvil) y de esfuerzo, con el mismo eje X
      KmBarsChart.jsx          # Barras de km por semana o por mes (versión compacta para el bloque)
      PeriodSelector.jsx       # Segmented control "Este mes · 3 meses · Todo" (Progreso y running)
      BodyBlock.jsx            # "Cómo está tu cuerpo": esfuerzo percibido promedio, nivel y tendencia
      FatigueChart.jsx         # Gráfico de línea del promedio semanal de esfuerzo (lo usa BodyBlock)
      ExerciseProgress.jsx     # Progresión de peso por ejercicio (buscador + gráfico); acepta initialExerciseId
      WeeklyStreakCard.jsx     # Tarjeta "Racha semanal" compartida: mismo frente; dorso de mejores rachas (Inicio) o "Este mes" (Progreso)
      StreakSection.jsx        # Progreso: tarjeta de racha, historial de rachas y corrección de semanas sin entrenar

    historial/                 # Pestaña Historial (ver sección "Pestaña Historial")
      HistorialPage.jsx        # Título, calendario mensual y lista de sesiones agrupada por mes
      MonthCalendar.jsx        # Calendario mensual por tipo de entrenamiento + detalle del día (modal)
      SessionList.jsx          # Lista completa de sesiones con un encabezado por mes ("Noviembre 2026"); notas hasta 2 líneas

    ui/
      Button.jsx / Card.jsx / Modal.jsx / RestTimer.jsx / FlipCard.jsx
      WeekReasonButtons.jsx    # Selector del motivo de una semana sin entrenar (Inicio y Progreso)

    layout/
      Layout.jsx               # Shell con BottomNav
      BottomNav.jsx            # Barra inferior: Inicio · Biblioteca · [+] · Historial · Progreso (2 + 2)

    auth/AuthScreen.jsx        # Login con Google
    onboarding/Onboarding.jsx  # Configuración inicial (10 pasos)
    configuracion/ConfigPage.jsx
    SplashScreen.jsx

  context/
    AuthContext.jsx            # user, profile, settings, profileStatus (loading/error/missing/ready), updateProfile, completeOnboarding
    WorkoutDraftContext.jsx    # Draft en localStorage para continuar sesión interrumpida
    WorkoutsContext.jsx        # Estado ÚNICO y compartido del historial COMPLETO de workouts: una sola carga, sync de borradores y listeners

  hooks/
    useWorkouts.js             # Lee el estado compartido de workouts (WorkoutsContext) y expone los cálculos derivados
    useStreak.js               # computeStreak memoizado: el mismo cálculo para Inicio y Progreso
    useWeekAnswer.js           # Guarda profile.semanasJustificadas (merge) con bloqueo de doble toque
    useDeload.js               # Semana de descarga
    useExercises.js            # Combina exercises.js + ejercicios custom del usuario
    useOnlineStatus.js         # Estado online/offline del navegador

  services/
    db.js                      # Todas las operaciones Firestore
    auth.js                    # Firebase Auth (Google sign-in)

  data/
    exercises.js               # Catálogo de ~75 ejercicios + MUSCLE_GROUPS
    routines.js                # 5 rutinas pre-armadas
    frases.js                  # Frases motivacionales pre/post entrenamiento

  utils/
    progression.js             # Doble progresión, Epley, bono de reps por salto
    weights.js                 # STANDARD_WEIGHTS, pesos aprendidos, nextWeight, floorWeight, deload
    routineGenerator.js        # generateRoutine(): selección y orden por patrón de movimiento + grupos (MUSCLE_BLOCKS)
    dailySuggestion.js         # computeDailySuggestion(): sugerencia diaria (pura, sin fetch)
    cardio.js                  # Tiempo/ritmo de cardio: toSeconds, formatDuration, computePace, etc.
    streak.js                  # REAL_WORKOUT_TYPES, STREAK_MIN_DAYS y computeStreak (semanas justificadas; usada en Inicio)
    streakView.js              # Ranking e historial de rachas, semanas vacías, formatos y aviso de racha cortada. Puro; con pruebas
    pendingWeeks.js            # getEmptyWeeks (todas las semanas vacías) y getPendingWeeks (las que pregunta Inicio). Puro; con pruebas
    homeNotices.js             # Cola de avisos de Inicio (orden, uno por vez, una vez por sesión). Puro; con pruebas
    weekAnswer.js              # Bloqueo de doble toque de la pregunta de semana sin entrenar. Con pruebas
    weeks.js                   # Aritmética pura de fechas YYYY-MM-DD y semanas lunes-domingo (addDays, mondayOf, ...)
    historyView.js             # Cálculos de la pestaña Historial: lista de sesiones, agrupación por mes y marca de PR. Puro; con pruebas en historyView.test.js
    viewPeriod.js              # Período de Progreso (month / 13w / all): VIEW_PERIODS, resolveViewPeriod, workoutsInRange, weekStartsOf. Lo comparten progressView.js y running.js
    running.js                 # Seguimiento de running: carreras válidas, ritmo por total, rangos, comparaciones, media móvil, conclusión, récords, resumen y detalle. Puro; con pruebas en running.test.js
    progressView.js            # Cálculos de la pantalla Progreso: período seleccionado, comparación mensual, barras de constancia, ranking de progreso de peso, esfuerzo percibido. Puro; con pruebas en progressView.test.js
    format.js                  # Formato de números (es-AR): formatKg, formatDeltaKg, formatPct, formatPercent, formatScore, formatNumber, formatKm, diffKg. Todo número visible pasa por acá
    progressStats.js           # MÓDULO ÚNICO de cálculos de Progreso (períodos 4w/12w/all, indicadores, récords, mayor progreso, más trabajado, totales, cansancio, dato clave). Puro; con pruebas en progressStats.test.js
    sessionDuration.js         # Duración real de la sesión de fuerza: precarga del cronómetro, conversión y lectura segura
    progressSet.js             # Serie de progreso (fila verde) del registro: opciones [+ peso | + reps], precarga por cantidad base (isExtra) y limpieza al guardar. Pura, con pruebas
    inactivity.js              # getInactivityInfo(profile) — aviso de inactividad
    reentry.js                 # Modo regreso: detecta si un ejercicio volvió de un parate sin llegar aún a su nivel previo
    returnRoutine.js           # Rutina de regreso: full body sugerido tras 15+ días sin fuerza, con pesos reducidos (solo si el usuario la elige)
    workoutCache.js            # Caché local del historial completo (nunca lanza; recorta si no entra en localStorage)
    draftQueue.js              # Cola offline de workouts (IDs fijos, candado de sync, aviso si localStorage falla)
    workoutSave.js             # Guardado con fallback a borrador (8 s), lista de workouts y lectura segura con contador
    withTimeout.js             # Tope de tiempo para promesas (la original no se cancela)
    profileLoad.js             # Carga del perfil con estados explícitos + screenFor (qué pantalla corresponde)
    dates.js                   # Helpers de fechas locales
    genero.js                  # textoGenero() para acordar género en textos
```

---

## Firestore — estructura de datos

```
users/{uid}/
  data/profile        → perfil del usuario (name, genero, objectives, nivel, inactividad, semanasJustificadas, ultimoCorteVisto, etc.)
  data/settings       → { deloadActive, restTimerSeconds, coverUrl, deloadsCompleted }
  data/achievements   → { [key]: { unlocked, at, detail } }
  data/favorites      → { ids: [exerciseId, ...] }
  data/never          → { ids: [exerciseId, ...] }
  workouts/{id}       → documentos de entrenamiento (ID generado en el cliente + setDoc; orderBy date desc)
  customRoutines/{id} → rutinas creadas por el usuario
  customExercises/{id}→ ejercicios creados por el usuario
  intentions/{weekKey}→ LEGACY: intención semanal (clave: 'YYYY-MM-DD' del lunes). Sin UI ni código que la lea o escriba desde noviembre 2026; los documentos existentes no se tocaron
  tabataRecords/{id}  → LEGACY, sin uso: la pestaña Tabata se eliminó (noviembre 2026). Los documentos existentes NO se borraron y ningún código los lee ni escribe
  tabataSettings/{tabataId} → LEGACY, sin uso (ajustes de la antigua pestaña Tabata). Se dejan en Firestore
```

### Estructura de un workout (Fuerza)

```js
{
  type: 'fuerza',
  date: 'YYYY-MM-DD',
  fatigue: 5,           // 1-10
  notes: '',
  deload: false,
  muscleGroups: ['Glúteos', 'Isquios'],
  regreso: true,        // opcional: sesión armada desde la "Rutina de regreso" (pesos reducidos a propósito)
  regresoPct: 15,       // opcional: % de reducción aplicado (solo informativo)
  durationSeconds: 3120, // duración real de la sesión en segundos (múltiplo de 60) o null = sin dato. Se precarga del cronómetro y es editable; los workouts viejos no lo tienen (sin migración). Ver LOGICA_TECNICA.md sección 25
  exercises: [
    {
      exerciseId: 'glut_01',
      name: 'Hip Thrust',
      muscle: 'Glúteos',
      originalMuscle: 'Glúteos',     // para replace (filtro de músculo original)
      originalExerciseId: null,       // si se hizo swap a alt, apunta al ejercicio original
      sets: [{ reps: 12, weight: 20 }, { reps: 12, weight: 22, isExtra: true }, ...]  // isExtra: serie de progreso / agregada con "+ Serie"
    }
  ],
  cinta: null | { tipo, min, kmh },  // cinta caminadora si aplica
  createdAt: serverTimestamp()
}
```

### Estructura de un workout (Cardio)

```js
{
  type: 'cardio', date, fatigue, notes, activity,
  durationSeconds,    // fuente de verdad del tiempo (segundos)
  tiempo,             // minutos, redondeado — derivado de durationSeconds, se mantiene por compatibilidad
  distancia,
  paceSecondsPerKm,   // segundos por km — derivado de durationSeconds/distancia
  ritmo,              // "m:ss" — derivado de paceSecondsPerKm, se mantiene por compatibilidad
  createdAt,
}
```
Workouts guardados antes de este campo no tienen `durationSeconds`/`paceSecondsPerKm` — todo el código que muestra un cardio pasa por `getEffectiveDurationSeconds()`/`getEffectivePaceSecondsPerKm()` (`utils/cardio.js`), que los derivan de `tiempo`/`distancia` si faltan. Ver `LOGICA_TECNICA.md` sección 18.

### Estructura de un workout (Clase)

```js
{ type: 'clase', date, fatigue, notes, clase, duracion, createdAt }
```

---

## Catálogo de ejercicios (exercises.js)

```js
{
  id: 'glut_01',
  name: 'Hip Thrust',
  muscle: 'Glúteos',         // grupo muscular principal (usado en filtros)
  group: 'Glúteo mayor',     // sub-grupo (solo display en detalle)
  level: 'A',                // A=compuesto pesado, B=compuesto sec., C=aislado, D=core
  equip: 'Barra/Mancuerna',
  alt: 'Puente de Glúteo',   // alternativa sin equipo (nombre libre-texto)
  secondary: 'Isquios',
  zone: undefined,           // solo existe en Abdominales: 'Superior'|'Inferior'|'Oblicuos'
  pattern: 'empuje_cadera',  // patrón de movimiento (usado por el generador de rutinas)
  unilateral: false,         // trabaja un lado del cuerpo por vez
}
```

**MUSCLE_GROUPS** (orden canónico):
```
Glúteos, Isquios, Cuádriceps, Abductores, Aductores, Gemelos,
Espalda, Pecho, Hombros, Tríceps, Bíceps,
Abdominales, Core & Estabilidad
```

**Catálogo (noviembre 2026): 90 ejercicios, 13 músculos, 23 patrones.** Por músculo: Glúteos 10, Isquios 8, Cuádriceps 9, Abductores 8, Aductores 4, Gemelos 4, Espalda 7, Pecho 5, Hombros 5, Tríceps 6, Bíceps 4, Abdominales 12, Core & Estabilidad 8. Se sumaron el músculo **Aductores** (`adu_01`–`adu_04`), los patrones `aduccion` y `carga` y 2 paseos con peso en Core & Estabilidad (`cor_05`, `cor_06`).

**Alias de ejercicios fusionados** (`EXERCISE_ALIASES` y `canonicalExerciseId` en `data/exercises.js`): seis duplicados se fusionaron (`glut_11`→`glut_02`, `glut_12`→`glut_05`, `hom_07`→`hom_03`, `bic_05`→`bic_02`, `isq_07`→`isq_06`, `hom_04`→`esp_07`). El historial guardado en Firestore **no se modifica**: conserva el id viejo y se traduce al id canónico al leer (`utils/exerciseAliases.js`, aplicado en `WorkoutsContext` para el historial, y en `db.js`/`WorkoutDraftContext` para favoritos, "never", rutinas propias y entrenamiento en curso). Para fusionar otro duplicado ver `LOGICA_TECNICA.md` sección 27.

**Clasificaciones corregidas**: `isq_03` (Sentadilla punta pies elevados) es ahora de Glúteos; `isq_08` Nordic Curl es nivel B; `gem_01` Salto a la soga es nivel C; `glut_08`, `glut_09`, `glut_patada_lateral` y `glut_abd_pausa` pasaron al músculo Abductores (los arrays `muscles` de las rutinas pre-armadas no cambiaron, para que la sugerencia diaria las siga encontrando).

**Ejercicios abdominales** tienen campo `zone`:
- `zone: 'Superior'` → abs_01-05
- `zone: 'Inferior'` → abi_01-04
- `zone: 'Oblicuos'` → obl_01-03
- Sin zone → obl_04 (Dead Bug, movido a Core & Estabilidad), cor_01-04, plancha-arrastre-mancuerna

**Helper `exDisplayName(e)`** — definido en FuerzaFlow.jsx, BibliotecaTab.jsx:
```js
const exDisplayName = (e) => e.zone ? `${e.name} (${e.zone})` : e.name
```
Se usa en todos los pickers y listas de ejercicios para mostrar "(Superior)" etc.

---

## Rutinas pre-armadas (routines.js)

5 rutinas con IDs fijos (no cambiar IDs — se almacenan en workouts de Firestore):

| ID | Nombre | Músculos |
|---|---|---|
| `rutina-cadena-posterior` | Isquios y Espalda | Isquios, Espalda |
| `rutina-empuje-vertical` | Piernas y Hombros | Cuádriceps, Glúteos, Hombros |
| `rutina-empuje-horizontal` | Pecho y Glúteos | Glúteos, Pecho |
| `rutina-fuerza-accesoria` | Fuerza Accesoria | Cuádriceps, Hombros, Tríceps, Bíceps, Gemelos |
| `rutina-gluteos` | Glúteos | Glúteos |

Cada entrada de ejercicio en la rutina:
```js
{ id: 'glut_01', level: 'A', sets: 4, muscle: 'Glúteos', alt: 'Alt display' }
```
El campo `alt` en el objeto de rutina es **solo para display** en la pantalla de selección. El alt usado durante la sesión viene de `exercises.js`.

---

## Generador de rutinas (`utils/routineGenerator.js`)

Función única `generateRoutine({ muscles, blocks?, count, equip, workouts, regenerate, neverIds?, patternsByMuscle?, referenceDate? })` (`neverIds`, `patternsByMuscle` y `referenceDate` son opcionales y los usa solo la rutina de regreso; `blocks` son los grupos generales, ver abajo), usada tanto por el tab "Generador" de Rutinas (`GeneradorTab.jsx`) como por el modo "Generador" inline del wizard de registro (`FuerzaFlow.jsx`) — antes eran dos implementaciones casi idénticas por separado.

- Cada ejercicio del catálogo tiene un `pattern` (patrón de movimiento, ej. `sentadilla`, `zancada`, `bisagra`, `empuje_horizontal`) y un flag `unilateral`. El generador nunca repite `pattern` en ejercicios consecutivos ni encadena dos unilaterales de tren inferior seguidos.
- Por cada músculo elegido, el ejercicio principal (nivel A/B) se elige por historial reciente del usuario (sesiones de ese ejercicio en los últimos 56 días) — esto se mantiene incluso al regenerar, para que la doble progresión (sección de Progresión de carga) tenga sesiones consecutivas del mismo ejercicio para comparar. Los accesorios sí se sortean al azar al regenerar.
- El orden final prioriza compuestos antes que aislados y deja el core siempre al final. No hay un campo compuesto/aislado: se deduce de `level` (A compuesto pesado, B compuesto secundario, C aislado, D core).
- **Reparto de `count`**: cada músculo o grupo elegido es un bloque; `floor(count / bloques)` para todos y el resto de a 1 a los primeros (5 ejercicios y 2 músculos → 3 + 2).
- **Músculos sin principal A/B** (Core & Estabilidad, o cualquier músculo con "Solo básico" si el filtro deja afuera sus A/B): no hay principal y se arma solo con accesorios.
- **Grupos generales** (`MUSCLE_BLOCKS`: Piernas · Tracción · Empuje · Brazos, noviembre 2026): cada grupo es una plantilla ordenada de 6 huecos por patrón (ej. Piernas: sentadilla → bisagra → empuje_cadera → zancada → curl_femoral/extension_rodilla → abduccion/gemelos). Un grupo toma los primeros *k* huecos que puedan cubrirse, eligiendo en cada uno el mejor nivel (A → B → C) por historial; un hueco sin candidatos se salta; con más ejercicios que huecos recorre la plantilla de nuevo; nunca repite ejercicio. Se pueden combinar grupos entre sí y con músculos sueltos (los grupos van primero en el reparto). Regenerar mantiene los huecos 1 y 2 de cada grupo por historial y sortea el resto. Sin `blocks` el resultado es idéntico al anterior (sugerencia diaria y rutina de regreso no cambian). Si lo elegido no admite ningún orden válido (ej. tres unilaterales de tren inferior en 4 ejercicios), se cambia un accesorio del grupo.
- **UI** (`GeneradorTab.jsx` y modo Generador de `FuerzaFlow.jsx`, iguales): fila "Grupos" arriba de los chips de músculos; elegir un grupo deshabilita (y quita de la selección) los chips de sus músculos; cantidad 3–6 sin grupos y 3–8 con grupos (al quitar el último grupo, 7/8 pasa a 6); "Generar rutina" se habilita con al menos un grupo o un músculo. Valores por defecto: cantidad 4, "Gym completo". El punto ámbar de "entrenado recientemente" usa 72 h en `GeneradorTab` (con leyenda) y 48 h en el generador de `FuerzaFlow`.
- `intercalateExercises` (en `FuerzaFlow.jsx`) ya no es parte del generador: sigue existiendo solo para ordenar la lista del modo **Libre** al filtrar por músculo.
- **"Solo básico"** (`isBasicEquip`): deja pasar los ejercicios cuyo `equip` contiene, como palabra y en singular o plural (sin acentos ni mayúsculas), "sin", "mancuerna(s)", "banda(s)" o "tobillera(s)"; con varias opciones ("Barra/Mancuerna") pasa si alguna es básica. **63 de 90** ejercicios (tras la reorganización del catálogo); todos los músculos tienen candidatos (Gemelos 2/4, Cuádriceps 3/9). Antes comparaba solo el plural "Mancuernas" y dejaba afuera ejercicios con "Mancuerna"; ya corregido. Detalle y lista de equipamientos que siguen afuera en `LOGICA_TECNICA.md` sección 16.
- **Aviso de rutina incompleta**: si la rutina generada tiene menos ejercicios que lo pedido o a algún músculo/grupo no le tocó ninguno, las dos pantallas del generador muestran debajo de la rutina una línea chica (ej. "Con Solo básico no hay ejercicios para Gemelos." / "Se generaron 7 de 8 ejercicios con el equipamiento elegido."). `generateRoutine` sigue devolviendo solo la lista; `generateRoutineDetailed` + `routineNotices` dan el detalle.
- Solo elige del catálogo base (`exercises.js`), no de ejercicios personalizados del usuario (esos no tienen `pattern`).
- Al usar una rutina generada, `FuerzaFlow.jsx` arma cada ejercicio con `buildEntry` (igual que una rutina prearmada), así que carga la última sesión real de cada uno — antes el tab standalone armaba los sets a mano sin ninguna precarga.

**Botón "✨ Sugerencia"** (modo libre de `FuerzaFlow.jsx`, debajo de "+ Agregar ejercicio"): recomienda un solo ejercicio a agregar a partir de lo ya cargado en la sesión, con la misma lógica de patrón/historial que el generador pero evaluada ejercicio por ejercicio (`suggestNextExercise`, en el mismo archivo). Prioriza cubrir primero el músculo con menos ejercicios en la sesión, un principal (nivel A/B) por músculo antes que accesorios, evita repetir el patrón del último ejercicio agregado y nunca vuelve a sugerir algo ya en la sesión. "Otra" pide otra opción sin repetir las ya mostradas en la ronda; "Agregar" usa `buildEntry` (misma precarga que cualquier otra vía).

Ver `LOGICA_TECNICA.md` sección 16 para el algoritmo completo y la fundamentación.

---

## Flujo de registro (WorkoutWizard)

**3 pasos:**
1. **Tipo** (`step=0`) → elige Fuerza / Cardio / Clase
2. **Detalle** (`step=1`) → FuerzaFlow / CardioFlow / ClaseFlow
3. **Sensación** (`step=2`) → slider fatigue 1-10 + (solo fuerza) campo "Duración (min)" precargado del cronómetro + nota libre → guardar

**Entrenamiento en curso persistente:** `WorkoutDraftContext` guarda el estado en `localStorage` (`workout_in_progress_{uid}`, con `startedAt`/`startedDate`/`updatedAt`) y lo respalda en Firestore (`users/{uid}/data/workoutInProgress`, debounced ~5s + flush al pasar a segundo plano). Sobrevive al cierre completo de la app (incluido iOS matando la PWA en segundo plano). Al reabrir, `Inicio.jsx` ofrece un modal "¿Continuás donde lo dejaste?" si hay contenido real y menos de 7 días; si tiene 7+ días se borra solo. Ver sección 19 de `LOGICA_TECNICA.md`.

**Timer de sesión:** se guarda `workout_start_ts` en localStorage cuando arranca el step 1. Se muestra en el header durante la sesión — que es **fijo (`sticky`)**: fecha, reloj y Cancelar quedan visibles al scrollear por una rutina larga (para que funcione, `Layout.jsx` usa `overflow-clip` en lugar de `overflow-y-auto` en `main` solo en `/registro`, porque un contenedor con overflow auto rompe `sticky`; `--top-offset` deja el header justo debajo de los avisos fijos de arriba) — y, en fuerza, precarga el campo "Duración (min)" del paso de guardado (redondeado; no se precarga si marcó menos de 5 min o más de 4 h, ni si la fecha no es hoy). Se guarda como `durationSeconds` (`null` si el campo queda vacío). Se borra al guardar o cancelar.

**Al guardar:** llama a `workoutsHook.saveWorkout(workout)` → `setDoc` con ID fijo (tope de 8 s; si no hay red o no confirma, queda como borrador local con el mismo ID y se sube solo después) → `load(true)` → muestra `WorkoutSummary`. Ver `LOGICA_TECNICA.md` sección 22.

**Navegación con estado:** desde Inicio o PreArmadasTab se puede navegar a `/registro` con `location.state = { type, routineId }`, lo que precarga el tipo y carga la rutina directamente.

---

## FuerzaFlow — lógica central

**Modos de carga de ejercicios:**
- `prearmada` → carga desde `builtinRoutines` o `customRoutines` por ID
- `libre` → el usuario elige músculos y la app genera una lista intercalada

**`buildEntry(ex)`** → convierte un ejercicio del catálogo en una entrada de sesión:
```js
{
  exerciseId: ex.id,
  name: ex.name,
  muscle: ex.muscle,
  originalMuscle: ex.muscle,
  level: ex.level,
  sets: [{ reps: suggestedReps, weight: lastWeight || 0 }, ...],
  fatigue: null,
}
```

**Intercalación:** `intercalateExercises(list)` ordena alternando tren inferior / superior, core al final.

**Alt swap (botón "Alternativa"):**
- Si `entry.originalExerciseId` está seteado → el ejercicio actual ES el alt → el botón muestra "↩ Volver: {origExName}" → click vuelve al original
- Si no → el ejercicio es el original → click carga el alt (busca por nombre en `exercises.js`) → setea `originalExerciseId`
- Esto garantiza toggle O→A→O sin cadenas

**Reemplazar ejercicio:**
- Botón morado "Cambiar" en cada ExerciseCard
- Abre modal filtrado por `entry.originalMuscle ?? entry.muscle`
- Al seleccionar: `buildEntry(newEx)` + preserva `originalMuscle`

**Panel "Agregar ejercicio":**
- Se muestra debajo de la lista de ejercicios
- Filtro por músculo (chips), luego lista de ejercicios
- Usa `exDisplayName(e)` para mostrar zona en abdominales

**Timer de descanso (RestTimer):**
- Se activa al completar una serie
- Tiempo configurable desde settings o sobreescrito por usuario

**Unidad por ejercicio** (campo `unit`: `'reps'` o `'secs'`, resuelto con `getExerciseUnit` en `utils/exerciseUnit.js`; ver `LOGICA_TECNICA.md` sección 24): los ejercicios en `'secs'` (Sentadilla isométrica, La Plancha, Plancha lateral, Hollow Body Hold) rotulan la columna "Seg", el peso es opcional y los segundos se guardan en `sets[].reps`. **No hay temporizador ▶ por serie** (se eliminó; `TIME_EXERCISES` ya no existe): solo queda el timer de descanso entre series. La pestaña Tabata (solo de referencia, sin temporizador) **se eliminó** en noviembre 2026; `'tabata'` queda únicamente como tipo de lectura histórica (ver sección "Pestaña Historial").

---

## Sistema de pesos y progresión de carga

**Parámetros por objetivo** (`OBJETIVO_PARAMS` en `progression.js`):
| Objetivo | Series | Reps min-max | Descanso |
|---|---|---|---|
| Tonificar | 3 | 12-15 | 75s |
| Ganar masa muscular | 4 | 8-12 | 105s |
| Ganar fuerza | 4 | 4-6 | 210s |
| Mejorar resistencia | 3 | 15-20 | 52s |
| Bienestar general | 3 | 10-15 | 75s |

### Pesos disponibles y aprendidos (`utils/weights.js`)

- `STANDARD_WEIGHTS`: unión de los pesos disponibles en los gimnasios del usuario (placas/mancuernas fijas).
- Además de esos valores fijos, el sistema **aprende** qué pesos usó realmente el usuario en cada ejercicio (`getLearnedWeights` en `useWorkouts.js`) y los suma al pool de candidatos, así las sugerencias respetan las variantes propias de cada gimnasio/equipo y no solo la tabla estándar.
- `getNextWeight(current, learnedWeights, equipCategory)`: prioriza el salto más chico disponible en el pool dentro de un tope de +25% (o +2.5kg); si no hay ninguno en rango, usa el salto típico histórico del usuario o un default por tipo de equipo.
- `floorWeight(target, learnedWeights)`: redondea hacia el valor del pool más cercano por abajo. Se usa en: el piso de +10 % de la sugerencia del modo regreso (`progression.js`), la línea de referencia del deload (`applyDeloadMultiplier`) y la reducción de pesos de la rutina de regreso (`reduceWeight` en `returnRoutine.js`). Ya **no** se usa para reducir la precarga automáticamente.

### Doble progresión (`getProgressionAdvice` en `progression.js`)

Compara las dos últimas sesiones reales de cada ejercicio:
- Sube el peso solo si **ambas** sesiones llegaron al umbral de reps del nivel del ejercicio (`REP_RANGES`: A/B 6-10, C/D 10-15) al mismo peso (excepto en modo regreso — ver más abajo — donde alcanza con 1 sola sesión).
- Al sugerir subir peso, las reps de la próxima sesión se recalculan con la **fórmula de Epley** (`estimateRepsAtWeight`) en vez de reiniciar al mínimo del rango, para que la sugerencia sea realista al nuevo peso.
- **Bono de reps por salto** (`getJumpRepBonus`): si el próximo peso disponible implica un salto proporcionalmente grande respecto al actual (típico con mancuernas livianas), exige 2-4 reps extra antes de subir, para no forzar un salto demasiado grande.
- Ejercicios de peso corporal (equipo "Sin equipamiento", peso actual 0): en vez de sugerir peso, sugiere sumar reps.

### Precarga y sugerencias opcionales (`FuerzaFlow.jsx`)

**La precarga es la última sesión real, tal cual** (mismas series/reps/pesos) — ninguna regla la modifica sola (ni deload, ni modo regreso) — **salvo la cantidad de series**: si la última sesión tuvo series extra (`isExtra`), se precarga solo la cantidad base (total − extras), descartando las series más livianas (desempate: menos reps, luego la más temprana) y conservando el orden (ej.: 18×12 / 20×12 / 24×14 / 25×12 extra → 20×12 / 24×14 / 25×12).

**Serie de progreso (fila verde)** — reemplaza a la antigua tarjeta "¡Podés superarte!" (eliminada, igual que "Hoy no" y el brillo violeta): cuando `getProgressionAdvice()` indica que corresponde progresar (misma doble progresión, modo regreso y bono por salto), `ExerciseCard` agrega **una fila extra en verde al final de la tabla**, con un selector de dos pills **[+ peso | + reps]** calculadas desde la **última serie**: "+ peso" = `getNextWeight` + reps por Epley (acotadas entre `repsMin` y las reps de esa serie); "+ reps" = **mismo peso exacto** y reps + 2 (tope 25). Por defecto "+ peso" si la sugerencia es de peso, si no "+ reps"; peso corporal: solo "+ reps". **Regla no negociable: la app nunca sugiere un peso menor al de la última serie** (si "+ peso" no es estrictamente mayor, no se ofrece; si ninguna opción es válida, no hay fila). La fila es **pendiente** hasta que se toca el selector o se edita un campo (entonces pasa a ser una serie real, sigue en verde); si queda pendiente al guardar, se descarta. Las series existentes ya no se modifican. Al eliminarla (cruz roja) no vuelve en la sesión (`suggestionDismissed` en el draft). **"+ Serie"** ya no copia la última: agrega una fila con el mismo selector y cálculo, ya aceptada (aunque no corresponda progresar). Ambas filas extra llevan el flag **`isExtra: true`**, que **sí se guarda en Firestore** (los demás flags de UI no). Si no corresponde progresar, se muestra solo una línea informativa ("Objetivo: N reps..." y, en modo regreso, "🔁 Volviendo a tu nivel (X kg)"). El botón de cada serie muestra una pequeña **cruz roja** cuando hay más de una serie. Ver `LOGICA_TECNICA.md` sección 13 y `src/utils/progressSet.js`.

---

## Deload (useDeload.js)

- `isActive` → `settings.deloadActive` (activación 100% manual, Configuración)
- `shouldSuggestDeload()` → promedio de fatiga de últimas 40 sesiones >= 7 (solo dispara el banner que lo sugiere)
- **Ya no modifica ningún valor precargado.** Cuando está activo, cada `ExerciseCard` muestra una línea de referencia ("Semana de descarga: probá con ~X kg", peso × 0.65 vía `applyDeloadMultiplier`) calculada en vivo — el usuario decide si la usa.

---

## Aviso de inactividad y modo regreso

- **Aviso de inactividad** (`Inicio.jsx` + `utils/inactivity.js`): si pasaron 14+ días desde el último entrenamiento real, al abrir la app se pregunta el motivo (enfermedad, lesión, estrés, descanso) y se guarda en `profile.inactividad`. Es puramente informativo: no crea workouts, no crea documentos de pausa, no afecta la racha.
- **Semana sin entrenar** (`utils/pendingWeeks.js` + `Inicio.jsx`): por cada semana completa sin entrenamientos entre las últimas 4 (posterior al primer entrenamiento y sin respuesta), al abrir la app se pregunta, de la más vieja a la más nueva, "¿Qué pasó?": Viaje, Enfermedad, Lesión, Otro motivo o "Ahora no". Se guarda en `profile.semanasJustificadas` (`{ lunes: motivo }`). Al responder, los botones quedan bloqueados hasta que se guarda y recién ahí aparece la semana siguiente: un doble toque nunca responde dos (`utils/weekAnswer.js`).
- **Racha cortada** (`utils/streakView.js` → `getCutNotice`): avisa la racha cortada más reciente si el corte fue en las últimas 4 semanas completas y no quedan semanas por responder. "Tu racha de N semanas terminó." (+ "¡Fue tu récord!" o "Fue tu 2ª/3ª mejor racha.") "Esta semana empezás una nueva 💪" (o "Ya llevás N semanas en la nueva 💪" si ya hay una racha en curso), botón "Dale". Al cerrarlo guarda `profile.ultimoCorteVisto` (fin de esa racha): una vez por racha.
- **Avisos de Inicio** (`utils/homeNotices.js`): cola borrador en curso > semana sin entrenar > racha cortada > aviso de inactividad > resumen semanal. Nunca hay dos a la vez; al cerrar uno aparece el siguiente en la misma sesión (tras una pausa corta) y cada uno se muestra como máximo una vez por sesión (carga de la app).
- **Modo regreso** (`utils/reentry.js` → `getReturnState`, integrado en `getProgressionAdvice`): reemplaza la vieja "vuelta suave", que reducía peso/series solo en la precarga. Ahora **no toca la precarga** — es un detector: si hubo un parate de 14+ días en un ejercicio y ya volvió, pero el peso de la última sesión todavía no alcanza el que manejaba antes (`preGapLevel`), la sugerencia de progresión se relaja (alcanza con 1 sesión en vez de 2, sin bono de salto, techo en `preGapLevel`) y la tarjeta de sugerencia muestra "🔁 Volviendo a tu nivel". Se autoexpira solo al alcanzar `preGapLevel`. Con motivo enfermedad/lesión guardado para ese parate, se exige la regla normal de 2 sesiones por precaución.
- **Rutina de regreso** (`utils/returnRoutine.js`, tarjeta en `Inicio.jsx`, precarga en `FuerzaFlow.jsx`): si pasaron **15+ días desde el último workout de type `'fuerza'`** (cardio/clase/tabata no cuentan), la sugerencia del día se reemplaza por la tarjeta "🔁 Rutina de regreso" con "Empezar" / "Hoy no" (oculta solo por ese día). Es un full body de 5 ejercicios armado con `generateRoutine` (rodilla, cadera posterior, empuje superior, tracción y core; el `historyScore` se cuenta desde la fecha del último fuerza, no desde hoy; respeta la lista `never`). **La precarga normal no cambia**: solo si el usuario toca "Empezar", los pesos de la última sesión real de cada ejercicio se reducen −10 % (15–28 días), −15 % (29–56) o −20 % (57+), +5 si `profile.nivel` es principiante, +5 si el motivo de inactividad de este mismo parate es enfermedad/lesión, redondeado con `floorWeight`; series y reps no cambian. La pantalla muestra "🔁 Regreso: pesos −X %" y el workout se guarda con `regreso: true` (cuenta como sesión real normal). No reemplaza ni modifica el aviso de 14 días ni el modo regreso: ese sigue encargándose de volver al nivel previo.
- Ver `LOGICA_TECNICA.md` secciones 13, 15 y 20 para el detalle completo (fórmulas, casos borde, justificación).

---

## Sugerencia diaria (`utils/dailySuggestion.js` → `computeDailySuggestion`)

Función **pura** (sin fetch propio a Firestore) evaluada contra el historial ya cargado en memoria por `useWorkouts` — antes hacía su propio `getWorkouts(uid, 500)` y, si fallaba por estar offline, sugería siempre la primera rutina fija como si no hubiera historial. Orden de evaluación:

1. **Ya entrenó hoy** → `trained_today`.
1b. **Rutina de regreso**: si pasaron 15+ días desde el último workout de fuerza → `{ type: 'regreso', ... }` (ver "Aviso de inactividad y modo regreso"); se omite si el usuario tocó "Hoy no" ese día (`skipReturn`).
2. **Descanso inteligente**: si ya cumplió `profile.diasSemana` (default 3) días distintos esta semana, o entrenó 3 días seguidos — ya no es un domingo fijo.
3. **Balance cardio/fuerza** de la semana actual (regla sin cambios): 0 cardio y 2+ fuerza, o 1 cardio con ≤2 días para cerrar la semana → sugerir Cardio.
4. **Elegir 2 músculos foco de fuerza**, solo entre `LOWER = [Glúteos, Isquios, Cuádriceps]` y `UPPER = [Espalda, Pecho, Hombros]` (nunca gemelos/abductores/brazos/core): excluye los entrenados ayer/anteayer, prioriza por menos volumen esta semana y más días sin entrenar, con tope de 14 días (así una rutina nunca entrenada no le gana siempre a todo lo demás, como pasaba antes).
5. Si hay una `builtinRoutine` que coincide exactamente con esos 2 músculos y no toca nada reciente → la sugiere. Si no, **genera** una rutina de 5 ejercicios con el mismo generador de rutinas (`routineGenerator.js`, sección de más arriba).

La sugerencia devuelve `{ type, routineId | generatedIds, routineName | title, muscles, reason }`. `Inicio.jsx` cachea el resultado en `localStorage` (`daily_suggestion_{uid}`) por día y por cantidad de entrenamientos reales, para no recalcular en cada render. El botón "Empezar": con `routineId` navega como antes; con `generatedIds` arma un draft con `pendingGeneratedIds` (mismo mecanismo que "Usar ahora" del generador) para que `FuerzaFlow` los arme con `buildEntry`.

**Alternativa de fuerza** (noviembre 2026): cuando la sugerencia es cardio o descanso, la tarjeta de Inicio muestra abajo a la izquierda un botón outline "Rutina de Fuerza" que cambia la tarjeta a una rutina de fuerza (`computeStrengthAlternative`: los mismos pasos 4–6 sin los chequeos de días cumplidos / 3 seguidos / balance cardio, mínimo 5 ejercicios, un solo músculo si es el único elegible, o `{ type: 'none' }` si se entrenó todo ayer y anteayer), con "Empezar" y "← Volver a la sugerencia"; se cachea por día en `daily_strength_alt_{uid}`.

Ver `LOGICA_TECNICA.md` sección 17 para el algoritmo completo.

---

## Sistema de logros (Logros.jsx)

34 logros permanentes (`ACHIEVEMENTS_META`; `tabataMaster` se eliminó junto con la pestaña Tabata y la vitrina ignora cualquier clave guardada en Firestore que ya no esté en la metadata) agrupados en: Consistencia, Fuerza, Cardio, Balance, Especiales; además hay 4 medallas semanales de un pool de 12.

Se computan **en el cliente** al cargar la home, comparando el array `workouts` con los logros ya desbloqueados en Firestore. Solo se graba si el logro no estaba desbloqueado.

Guardado en Firestore: `users/{uid}/data/achievements → { [key]: { unlocked: true, at: Timestamp, detail: string } }`

Display: modo `compact` (4 más recientes en home) y modo vitrina (modal con grid 3 columnas, flip card frente/reverso).

**Racha semanal 3+** (`utils/progressStats.js` → `computeWeeklyStreak3Plus`; **hoy solo se ve como total en el dorso de la tarjeta de Inicio**, desde el 9 de noviembre de 2026, commit `e4a0acf`): la cantidad **TOTAL** de semanas (lunes a domingo) de todo el historial con **3 o más días distintos** de entrenamiento real (fuerza/cardio/clase/tabata, `REAL_WORKOUT_TYPES`; `tabata` se mantiene solo para leer workouts históricos). **No requiere semanas consecutivas y nunca baja**; la semana en curso suma apenas llega a 3 días. Reemplazó a la racha de semanas consecutivas: en ese commit se eliminaron `computeStreak`, `computeStreakStats` y `getCurrentStreak`.

**Logros "Racha de fuego" y "Racha élite"** (`achievements.js` → `computeMaxStreak(workouts, 3)`): 4 y 12 semanas **estrictamente seguidas** con 3+ días distintos. Cualquier semana con menos de 3 días corta; no hay semanas neutras ni justificadas.

**`computeStreak()`** (`utils/streak.js`): **la usan Inicio y Progreso** (tarjeta de racha, historial y aviso de racha cortada); los logros no la usan. Regla **estricta, sin comodín**: semanas de 3+ días suman; de 1-2 días son neutras y cierran el bloque de semanas vacías; las vacías justificadas como `viaje`, `enfermedad` o `lesion` son neutras (máximo 3 por bloque de vacías consecutivas); la **1ª semana vacía sin justificar** (o respondida como `otro`, o la 4ª justificada del bloque) vuelve la racha a 0; la semana en curso nunca cuenta como vacía. Firma: `computeStreak(workouts, semanasJustificadas = {}, today)`, donde `semanasJustificadas` es `profile.semanasJustificadas` (`{ lunes: motivo }`, ya se guarda desde la pregunta de Inicio). Devuelve `{ current, record, history, currentInicio, currentFin }` (cada racha de `history`: `{ inicio, fin, semanas, corte, motivo }`). Ver `LOGICA_TECNICA.md` secciones 1 y 26.

**Módulo de cálculos de Progreso** (`utils/progressStats.js`, `LOGICA_TECNICA.md` sección 26): fuente única del total "semanas con 3+ días", de los **récords** (métrica principal por ejercicio: kg, seg o reps; los usa el logro "Superaste 3 PRs") y del **estado de cansancio** (`getFatigueStatus`: promedio de las últimas 2 semanas completas ≥ 7 con ≥ 3 registros; lo usa la sugerencia de descarga). Los ejercicios se agrupan por id del catálogo o por nombre normalizado (las alternativas `alt-…` no fragmentan el historial). Las pruebas automáticas (`npm test`, vitest) cubren el módulo.

**Objetivo semanal:** `profile.diasSemana` (2 a 6, valor inicial 4 en el onboarding, respaldo 3). El anillo de Inicio se llena con ese objetivo.

**Tarjeta "Racha semanal"** (Inicio y Progreso; `components/progreso/WeeklyStreakCard.jsx` sobre `FlipCard.jsx`, cálculo en `hooks/useStreak.js`): se da vuelta al tocarla, alto fijo de 140 px. **Frente idéntico en las dos**: "Racha semanal", `🔥 {current}`, "semanas seguidas con 3+ días" y "Récord: N" / "¡Es tu récord!" / (con 0) "Esta semana podés empezar una nueva". **Dorso en Inicio**: "Tus mejores rachas" (las 3 más largas, incluida la en curso, "N semanas · mar–may 2026") y "N semanas con 3+ días en total". **Dorso en Progreso**: "Este mes", "X,X días por semana" y % de fuerza, cardio y clase con `TYPE_COLORS`; sin entrenamientos, "Todavía no entrenaste este mes". En Inicio, la card de días muestra "Esta semana" y se llena con `profile.diasSemana`.

---

## Pantalla Progreso

Una sola pantalla con scroll (`pages/Progreso.jsx` → `components/progreso/ProgresoPage.jsx`), sin tabs, enfocada en el **análisis**. El calendario y la lista de sesiones viven en la pestaña **Historial** (`/historial`). Los cálculos viven en `utils/progressView.js` (puro) y todo número pasa por `utils/format.js`. Detalle de cada fórmula en `LOGICA_TECNICA.md`, sección 29.

Orden de arriba hacia abajo:
1. **Encabezado**: "Tu progreso", línea muted con el histórico ("77 entrenamientos · 7 meses entrenando") y la frase motivacional (solo si es corta).
2. **Selector de período** (segmented control): "Este mes" · "3 meses" · "Todo" (por defecto "Este mes"). "Este mes" va del día 1 del mes en curso hasta hoy y **todas sus comparaciones son contra el mismo tramo del mes anterior** (del 1 al mismo día; si el mes anterior es más corto, hasta su último día). Afecta la tarjeta de Constancia (contenido y gráfico) y los bloques "Más fuerte que antes", "Tu running" y "Cómo está tu cuerpo"; no afecta la racha ni su historial.
3. **Constancia** (`ConstanciaBlock`, la tarjeta grande) **responde al período**. **Este mes = en vivo**: etiqueta "NOVIEMBRE VS OCTUBRE · DEL 1 AL 15", número grande con los **días entrenados** en el mes (días distintos) y debajo "días entrenados en noviembre", "N de 4 días esta semana"; debajo, la **comparación en filas** contra el mismo tramo del mes anterior (días entrenados, km corridos, récords de peso y esfuerzo promedio; dato actual, dato anterior y diferencia con flecha; mejora en verde, empeora en gris, el esfuerzo siempre neutral, nunca rojo; una fila se oculta si vale 0 en ambos meses) y una línea chica con el mes anterior completo ("Octubre completo: 12 días · 25,3 km"). Cálculo en `computeMonthReport`. **3 meses y Todo = resumen de cierre** (`computePeriodSummary`): etiqueta ("ÚLTIMOS 3 MESES" / "DESDE ABRIL"), titular generado por reglas (objetivo sostenido > subió peso en 3+ ejercicios > mejoró el ritmo > hábito mantenido) y filas de apoyo: constancia (días por semana promedio y semanas que cumplen el objetivo), qué entrenaste (barra segmentada con %), fuerza, cardio (running) y, solo en Todo, mejor mes. Sin estado de la semana (es info del presente). Debajo, en todas las vistas, el gráfico de barras de **días distintos** entrenados apilados por tipo con línea punteada en `profile.diasSemana`; en "Este mes" son las semanas de los dos meses (hasta 12), separadas por una línea fina y con el nombre de cada mes debajo.
- **Tu racha e Historial de rachas** (`StreakSection`, entre Constancia y "Más fuerte que antes"): la tarjeta de racha con dorso "Este mes"; la lista de todas las rachas (de la más reciente a la más vieja, con "en curso" y "🏆 récord"); bajo cada cortada, "Se cortó la semana del dd/mm/aa · sin responder / otro motivo / 4ª semana justificada seguida" (tocable salvo la 4ª) y el desplegable "Todas las semanas sin entrenar" (cerrado, de a 12, sin límite de antigüedad). Las respuestas se editan con el mismo selector de Inicio y la racha se recalcula al instante. El selector conserva sus íconos (excepción a la regla de emojis de la pantalla).
4. **Más fuerte que antes** (`StrengthBlock`): hasta 5 ejercicios con mayor progreso de peso en el período; tocar una fila abre `ExerciseProgress` en un Modal; "Ver todos los ejercicios" abre el buscador.
5. **Tu running** (`RunningBlock`, debajo de "Más fuerte que antes", respeta el período): km del período como número protagonista, cantidad de carreras, ritmo promedio y tendencia contra el período anterior (solo con ≥ 3 carreras de ritmo válido en cada uno; verde si mejora, gris si no, nunca rojo) y un mini gráfico de km por semana (por mes en "Todo"). Con menos de 2 carreras en el período muestra un estado vacío amable. **Tocarlo abre `/progreso/running`** (con el período elegido). Reglas en `utils/running.js` (`LOGICA_TECNICA.md`, sección 31).
6. **Cómo está tu cuerpo** (`BodyBlock` + `FatigueChart`): esfuerzo percibido promedio (campo `fatigue`), nivel (Liviano / Moderado / Alto), tendencia vs. el período anterior y gráfico semanal. Nunca rojo ni 🔥.

El calendario mensual y la lista de sesiones **ya no están en Progreso**: se movieron a la pestaña Historial. Ningún texto de Progreso apunta a un historial interno.

Reglas visuales de la pantalla: todas las tarjetas son `Card` (`ProgressCard`) con fondo surface, mismo borde y radio (la de Constancia es más grande, `p-5`); títulos de sección en mayúsculas pequeñas muted; un solo número protagonista por bloque; verde-light = mejora, ámbar = alerta, violeta = acento; sin coral; emojis solo 🔥 (racha) y 🏆 (récords).

Eliminados en este rediseño: las tarjetas "Tu camino" y "Tus victorias" (`CaminoCard`, `VictoriaCard`), "Esta semana" (`WeekRow`), "Principales progresiones", y los indicadores de días únicos, % de mayor progreso, ejercicio más trabajado, PRs históricos y fatiga como "victoria". `WorkoutHistorial.jsx` (calendario + historial) pasó a llamarse `MonthCalendar.jsx` y, junto con la lista de sesiones (antes `UltimasSesiones.jsx`, hoy `SessionList.jsx`), se mudó a `components/historial/`.



### Pantalla de running (`/progreso/running`)

Ruta anidada en el mismo `Layout` (`pages/ProgresoRunning.jsx` → `components/progreso/RunningPage.jsx`); la barra inferior sigue marcando Progreso. Encabezado con botón volver (vuelve a `/progreso` conservando el período), título "Running" y el mismo selector de período, que arranca con el que estaba elegido en Progreso. Todo el cálculo está en `computeRunningDetail` (`utils/running.js`). Secciones de arriba hacia abajo, con las mismas tarjetas y títulos que Progreso y el verde de cardio de `TYPE_COLORS` para running:
1. **Distancia**: barras de km por semana (Este mes / 3 meses) o por mes (Todo); debajo, total del período y carrera más larga.
2. **Ritmo**: un punto por carrera, eje Y invertido (más rápido arriba) con etiquetas mm:ss y una línea suave de media móvil de 3 carreras; leyenda "↑ más rápido".
3. **Esfuerzo**: línea del campo `fatigue` de cada carrera (1 a 10), con el mismo eje X que el de ritmo y alineado justo debajo; las carreras sin esfuerzo no tienen punto.
4. **Conclusión**: una frase por reglas (primer tercio vs. último tercio, mínimo 6 carreras; si hay menos no se muestra).
5. **Récords** (de todo el historial): carrera más larga, mejor ritmo (solo carreras de 3 km o más) y semana con más km, con fecha.
6. **Carreras**: lista del período, la más reciente primero (fecha, km, tiempo, ritmo, esfuerzo y notas con `line-clamp-2`).

---

## Pestaña Historial

Ruta `/historial` (`pages/Historial.jsx` → `components/historial/HistorialPage.jsx`), cuarto ítem de la barra inferior (ícono de calendario) entre Biblioteca/[+] y Progreso: **Inicio · Biblioteca · [+] · Historial · Progreso** (2 + 2, el botón "+" sigue centrado). Mismo estilo que Progreso (`ProgressCard`, `SectionTitle`, espaciados). Los cálculos viven en `utils/historyView.js` (puro). Detalle en `LOGICA_TECNICA.md`, sección 30.

De arriba hacia abajo:
1. **Título** "Historial" y una línea muted con el total de sesiones.
2. **Calendario** (`MonthCalendar`): mes navegable con color por tipo; tocar un día abre el detalle.
3. **Sesiones** (`SessionList`): **todas** las sesiones, de la más reciente a la más antigua, agrupadas por mes con un encabezado por mes ("Noviembre 2026" y la cantidad). Cada tarjeta: tipo, esfuerzo, 🏆 PR, hace cuánto, detalle y notas (hasta 2 líneas).

**Tabata (noviembre 2026):** la pestaña, `pages/Tabata.jsx`, `components/tabata/`, `data/tabatas.js`, las funciones de `db.js` de `tabataSettings`/`tabataRecords` y el logro `tabataMaster` se eliminaron. **No se borró ningún dato de Firestore.** `'tabata'` se mantiene **solo como tipo de lectura**: sigue en `REAL_WORKOUT_TYPES`, `BAR_TYPES` y la prioridad de colores de `progressView.js`, `workoutTypes.js` (color y etiqueta), `TabataIcon` (lo usa `WorkoutIcon`), los calendarios, `SessionList`, `WeekCalendar` e Inicio; así cualquier workout `type: 'tabata'` histórico sigue visible y sumando a racha y constancia. La app ya no puede crear workouts tabata.

---

## Auth y perfil (AuthContext)

`AuthContext` expone: `{ user, profile, settings, profileStatus, loading, authTimedOut, retryProfile, updateProfile, completeOnboarding, updateSettings }`

**Flujo de inicio:**
1. `onAuthChange` → si hay user nuevo, pasa a `profileStatus: 'loading'` (pantalla "Cargando…") y carga `profile` y `settings` en paralelo (tope 15 s)
2. Si `!user` → `AuthScreen` (login)
3. Si la carga falla o tarda → pantalla con "Reintentar" (nunca onboarding)
4. `Onboarding` (10 pasos) solo si el servidor confirmó que el perfil no existe, o existe con `onboardingDone` distinto de true
5. Si todo OK → rutas normales

Decide `screenFor` (`utils/profileLoad.js`). Ver `LOGICA_TECNICA.md` sección 23.

**Profile** almacena: `name`, `genero` ('femenino'|'masculino'|'otro'), `objectives[]`, `objetivo` (string primario), `nivel`, `diasSemana`, `tiposPreferidos[]`, `tipoRutina`, `sesionesFuerzaObjetivo`, `lesionesYes`, `lesiones`, `equipamiento`, `onboardingDone`, `inactividad` (último parate detectado — ver "Aviso de inactividad y modo regreso"). El campo legacy `pausa` ya no se pregunta ni se guarda (ni en el onboarding ni en ConfigPage) y ningún código lo lee; los perfiles viejos en Firestore pueden conservarlo y no se borra.

**Settings**: `deloadActive`, `restTimerSeconds` (default 90), `coverUrl`.

---

## Géneros en textos (utils/genero.js)

```js
textoGenero(genero, masc, fem, neutro)
```
Usado en logros, mensajes y saludos para adaptar terminaciones.

---

## Fechas — convención

- Todas las fechas de workouts son strings `'YYYY-MM-DD'` en hora local (no UTC).
- `getTodayLocal()` en `utils/dates.js` devuelve la fecha local correcta (evita bug UTC+offset).
- Las semanas van de **lunes a domingo**.
- `weekKey()` devuelve el lunes de la semana actual como string.

---

## Caché y localStorage

| Key | Contenido |
|---|---|
| `workouts_cache_{uid}` | Historial completo de workouts (evita spinner en recarga; se recorta a 300/100 si no entra en la cuota) |
| `workout_in_progress_{uid}` | Entrenamiento en curso (WorkoutDraftContext) — con respaldo en Firestore, ver sección 19 de LOGICA_TECNICA.md |
| `workout_draft_{uid}` | Cola offline de workouts ya completados sin confirmar en Firestore (draftQueue.js; `_draftId` = ID definitivo; se sube al abrir, al volver la red y al volver a primer plano) — no confundir con el anterior |
| `workout_start_ts` | Timestamp de inicio de sesión (timer) |
| `post_frase_YYYY-MM-DD` | Frase post-entrenamiento del día (se fija por día) |
| `weekly_summary_{weekKey}` | Estado del modal de resumen semanal |

---

## Diseño visual

- **Paleta** (Tailwind theme `app.*`):
  - Fondos: `bg=#0D0D12`, `surface=#13131A`, `elevated=#1A1A26`
  - Acento: `purple=#7C5CBF`, `purple-light=#9B7FD4`
  - Verde: `green=#2D6A4F`, `green-light=#40916C`
  - Azul: `blue=#1A4A7A`, `blue-light=#4A9EDB`
  - Texto: `text=#F0EEF8`, `muted=#9090A8`
  - Alerta: `coral=#E57373`, `amber=#F59E0B`, `gold=#D4AF37`
- **Mobile-first**, `max-w-mobile=430px`
- **PWA**: manifest + service worker (vite-plugin-pwa, modo `generateSW`)

---

## Convenciones del código

- Los componentes más importantes tienen comentarios de sección `// ─── Nombre ───`
- Los pickers de ejercicios siempre usan `exDisplayName(e)` (nunca `e.name` directo) para mostrar la zona en abdominales
- `originalMuscle` se preserva siempre en `replaceWithExercise` para que el modal de reemplazo filtre por el músculo correcto
- `originalExerciseId` se setea cuando se activa el alt, se limpia cuando se vuelve al original
- Las fechas de workouts nunca se convierten a `Date` para comparaciones — se comparan como strings `'YYYY-MM-DD'`
- **Todo número visible pasa por `utils/format.js`** (`formatKg`, `formatDeltaKg`, `formatPct`, `formatPercent`, `formatScore`, `formatNumber`, `formatKm`). Nada de `toFixed`, `${x}kg` ni `${x}%` en la UI. Es solo presentación: lo guardado en Firestore y la lógica de cálculo no cambian
- **Texto dinámico que no se sale de su recuadro** (se revisa a 320 px de ancho): en una fila `flex` con texto de largo variable (nombres, notas, fechas relativas), el texto lleva `min-w-0` y `truncate` (una línea) o `break-words` (varias), y los elementos de ancho fijo (chips, íconos, cifras, botones) llevan `shrink-0`. Si la fila puede quedar apretada, se usa `flex-wrap` para que baje de línea en vez de desbordar (ejemplo: tarjeta de `SessionList`, con 🏆 PR y la fecha). Los títulos de `Modal` ya hacen wrap sin empujar la ✕. Las tarjetas de alto fijo (trofeos de la vitrina, 132 px) tienen que contener el texto más largo de la metadata
- El build siempre va a `dist/` (excluida de git), deploy con `firebase deploy --only hosting`

---

## Documentación técnica extendida

Ver `LOGICA_TECNICA.md` para lógicas complejas, decisiones de producto, bugs conocidos y estructura de datos detallada.
