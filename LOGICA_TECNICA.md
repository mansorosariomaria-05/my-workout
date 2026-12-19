Última actualización: 2026-12-18 · commit be95a6d

# Lógica Técnica — My Workout

Reglas, fórmulas, umbrales y nombres de funciones/archivos de la app tal como están en el código. La arquitectura general está en `CONTEXTO.md`. Si tocás una de estas lógicas, actualizá la sección correspondiente.

**Índice:**
1. Convenciones
2. Datos en Firestore
3. Auth y carga del perfil
4. Historial: guardado, sincronización y lectura
5. Entrenamiento en curso
6. Registro de fuerza: precarga y serie de progreso
7. Pesos y doble progresión
8. Modo regreso (por ejercicio)
9. Baja automática de pesos después de un parate
10. Aviso de inactividad
11. Semana de descarga
12. Duración de la sesión de fuerza
13. Cardio y clase
14. Generador de rutinas
15. Inicio: orden, días de la semana, sugerencia del día y anillo
16. Racha y avisos de Inicio
17. PRs y mejoras
18. Pantalla Progreso
19. Running
20. Historial
21. Alias de ejercicios
22. Formato de números
23. Pendiente / no implementado
24. Deuda técnica detectada
25. Datos del plan semanal eliminado
28. Pares y descanso en el registro
35. Biblioteca: modelo de clasificación

(Las secciones 26, 27, 29 a 34 y 36 describían el plan semanal, eliminado el 18/12/2026. El código y la documentación completos están en la etiqueta de git `con-plan-semanal`.)

---

## 1. Convenciones

- **Fechas**: los workouts guardan `date: 'YYYY-MM-DD'` en hora local y se comparan como strings. Las funciones están en `utils/dates.js`: `getTodayLocal()`, `dateToLocal(date)`, `getWeekStartLocal()`, `parseLocalDate(str)`, `toDateStr`, `todayStr` y `getMonthDays`.
  - Para hacer aritmética de fechas se usa `parseISO(date + 'T12:00:00')` (mediodía local, inmune a UTC/DST).
  - Nunca se usa `toISOString()` para fechas locales.
  - `utils/weeks.js` hace aritmética pura sobre strings (`addDays`, `mondayOf`, …).
- **Semanas**: van de lunes a domingo.
- **Orden de workouts** (`utils/workoutOrder.js`): `date` no tiene hora, así que a igual fecha se desempata por el momento de creación. `compareWorkoutsDesc` (más reciente primero) y `compareWorkoutsAsc` (cronológico, su inverso exacto).
  - Momento de creación (`workoutCreatedMs`): `createdAt` de Firestore (`toMillis()`), `createdAt` serializado por el caché de localStorage (`{ seconds, nanoseconds }`), `createdAt` numérico (ms, workouts recién guardados en esta sesión) o `_draftCreatedAt` de un borrador pendiente.
  - Al que le falta el dato queda como más viejo que el que lo tiene. Si les falta a los dos, el comparador da 0 y se conserva el orden de entrada (sort estable); los que ordenan una lista con índice desempatan por ese índice.
  - Los importados tienen `createdAt` a la medianoche local de su fecha: entre ellos el orden no cambia. No hubo migración.
  - Lo usan todos los lugares que eligen "la última sesión" o recorren el historial en orden: `composeWorkoutList` (la lista `workouts` de toda la app), `exerciseSessions` (precarga con `getLastWeightsForExercise`, doble progresión con las 2 primeras, modo regreso con `getExerciseSessions`), `getReturnState`, `getLearnedWeights`, `getLastFatigueForExercise`, `detectImprovements`, el orden del día en `WeekCalendar`, Historial (`findPRWorkouts`, `computeSessionList`), Progreso (`groupExercises`, `strengthSessions`, `strengthHistory`) y running (`validRuns`). `detectPRs` usa el máximo de todo el historial y no depende del orden.
- **Tipos reales**: `REAL_WORKOUT_TYPES = ['fuerza','cardio','clase','tabata']` (`utils/streak.js`).
  - `pausa` y `descanso` (legacy) se ignoran en todos lados.
  - `tabata` solo existe en datos viejos; la app ya no lo crea.
- **Sin dato = `null`, nunca 0**:
  - Fatiga: `fatigueToSave` deja 1–10, el resto es `null`.
  - Duración de clase: `classMinutesToSave` deja valores > 0, el resto es `null` (`utils/optionalFields.js`).
  - Esfuerzo de la sesión: `rpeToSave` deja enteros 1–10, el resto es `null`. Tipo de salida: `runTypeToSave` deja un valor de `RUN_TYPES` solo en Running, el resto es `null`.
  - Ningún promedio cuenta un valor faltante.
  - Los workouts anteriores al 30-11-2026 pueden traer `fatigue: 5` o `duracion: 60` por defecto. No se distinguen ni se migraron.
- **Fechas futuras**: se ignoran en racha, progreso, running y la baja automática de pesos. Excepciones en la sección 24.
- **Números visibles**: todos pasan por `utils/format.js` (sección 22).
- **Layout (sin desbordes horizontales)**:
  - Ancho máximo 430 px (`max-w-mobile`), centrado. Lo respetan `Layout`, `BottomNav`, `Modal` y las barras fijas superiores (sin conexión y entrenamiento en curso: `left-0 right-0 mx-auto max-w-mobile`).
  - Márgenes laterales simétricos: el contenido va con `px-4` (o `px-6` en onboarding y login) y los campos usan `w-full` dentro de ese padding. `box-sizing: border-box` es global (`index.css`).
  - Avisos flotantes: `fixed inset-x-0 mx-auto w-fit max-w-[calc(100%-2rem)]`, con texto que puede partirse en varias líneas (nunca `left-1/2 -translate-x-1/2` con `nowrap`).
  - Filas flex con texto que escribe la persona (nombres propios, actividades, notas): el texto lleva `min-w-0 break-words` para que una palabra larga no estire la fila.
  - Inputs nativos en iOS (`index.css`): `date` y `time` con `appearance: none`, `display: block`, `min-width: 0`, `max-width: 100%` y `box-sizing: border-box`; texto interno centrado con `::-webkit-date-and-time-value`. Además necesitan alto explícito (`h-9`, `h-[3.25rem]`), porque iOS colapsa el campo vacío. `number` y `select` llevan `min-width: 0` y `max-width: 100%`.
  - Fecha de nacimiento: `components/ui/DateInput.jsx`. Arranca vacío con "Elegí tu fecha" (iOS no muestra el placeholder nativo). Al enfocarlo vacío precarga hace 30 años (`dateYearsAgo`) para que el selector no abra en hoy; si se cierra sin cambios, vuelve a quedar vacío. Los cambios por precarga llegan con `{ prefill: true }` y los errores se muestran solo después de que la persona elige una fecha.
  - No se usa `overflow-x: hidden` en `body` ni en contenedores generales para tapar desbordes.
- **Pruebas**: `npm test` (vitest, entorno Node, `vitest.config.js`). Hay tests para casi todos los `utils/*`.

---

## 2. Datos en Firestore

Rutas en `users/{uid}/…` (ver `CONTEXTO.md`). Todo pasa por `services/db.js`.

- **Workouts** (`workouts/{id}`):
  - ID generado en el cliente (`newWorkoutId`) y escrito con `setDoc`. Sin `id` se usa `addDoc`, que solo usa la importación de `ConfigPage`.
  - `createdAt` es `Timestamp.fromMillis(createdAtMs)`, el mismo valor en todos los reintentos.
  - La importación usa la medianoche local de la fecha.
  - Lectura: `getWorkoutsSnapshot(uid, limitN = null)` con `orderBy('date','desc')`, sin límite. Devuelve `{ workouts, fromCache }` y propaga errores.
- **Campos por tipo**:
  - `fuerza`: `exercises[{ exerciseId, name, muscle, originalMuscle, originalExerciseId?, unit, sets[{ reps, weight, isExtra? }] }]`, `durationSeconds | null`, `cinta | null` (`{ tipo, min, kmh, inclinacion }`), `regreso?`, `regresoPct?`. `isExtra` solo aparece en sesiones viejas; ya no se escribe.
  - `cardio`: `activity`, `durationSeconds`, `tiempo`, `distancia`, `paceSecondsPerKm`, `ritmo`, `runType`, `rpe`.
  - `clase`: `clase`, `duracion`, `rpe`.
  - Los workouts anteriores al 14-12-2026 no tienen `runType` ni `rpe`; se leen como `null`.
  - Comunes a todos: `type`, `date`, `fatigue`, `notes`, `deload` (= `settings.deloadActive` al guardar), `muscleGroups` (vacío salvo en fuerza; en fuerza, `workoutMuscleGroups`: músculos de los ejercicios sin "Movilidad") y `createdAt`.
- **`customExercises/{id}`**: `{ id: 'custom_' + Date.now(), name, muscle, group = muscle, level: 'C', equip: '', alt: '', custom: true }`. No tiene `pattern`, `unilateral` ni `unit`.
- **`customRoutines/{id}`**: ordenadas por `createdAt` desc. Al leerlas se normalizan los alias (sección 21).
- **`data/achievements`**: sin uso desde el 2026-12-14 (se eliminó el sistema de logros). Los documentos quedan en Firestore; la app no los lee ni los escribe.
- **`data/plan`**: documento del plan semanal eliminado. Solo se lee (`getPlan`); nada lo escribe ni lo borra. Qué se lee: sección 25.
- **`data/settings`**: `{ deloadActive, restTimerSeconds, coverUrl, evitarEspalda? }` (+ `deloadsCompleted` legacy, que ya no se escribe ni se lee). `evitarEspalda` ("Evitar peso en la espalda baja") existe recién cuando se toca en Configuración. Si no existe el documento se usa `DEFAULT_SETTINGS` (`utils/profileLoad.js`): `{ deloadActive: false, restTimerSeconds: 90, coverUrl: '' }`.
- **`data/profile`**: lo escriben `updateProfile` (solo los campos recibidos, `setDoc` merge) y `completeOnboarding`. Campos y lectores en `CONTEXTO.md`.
  - `inactividad = { motivo: 'enfermedad'|'lesion'|'estres'|'descanso'|'sin_respuesta', lastWorkoutDate, days, answeredAt }`.
  - `semanasJustificadas = { [lunes]: 'viaje'|'enfermedad'|'lesion'|'otro' }`, solo lectura.
  - `ultimoCorteVisto = 'YYYY-MM-DD'`.
- **`data/favorites` y `data/never`**: `{ ids }`. `getNeverList` y `toggleNever` se usan (`toggleNever` desde Configuración → "Qué evitar"); `getFavorites` y `toggleFavorite` no tienen llamadores.
- **Legacy sin uso**: `intentions/*`, `tabataRecords/*`, `tabataSettings/*`, documentos `type: 'pausa'` o `'descanso'` y `profile.pausa`. No se borraron.
- **Reglas de Firestore**: no están en el repo; se gestionan en la consola del proyecto `my-workout-ro`. Hacen falta `create` y `update` sobre `workouts/*` (un reintento es un update) y escritura en `data/{docId}`.

---

## 3. Auth y carga del perfil

- **Auth**: `browserLocalPersistence`.
  - `user === undefined` significa indeterminado: pantalla de carga. A los 15 s pasa a `authTimedOut` con "Reintentar" y nunca se fuerza `null`.
  - `null` significa sin sesión: `AuthScreen`.
- **`profileStatus`** (`AuthContext`): `idle` | `loading` | `error` | `missing` | `ready`.
  - Orden de `screenFor` (`utils/profileLoad.js`): `session-timeout` → `loading` → `auth` → `profile-error` → `onboarding` → `app`.
- **`loadProfileState`**: lee perfil y settings con tope de 15 s (`PROFILE_LOAD_TIMEOUT_MS`). Resultado según lo que vuelve:
  - Inexistente y `fromCache`: `error`.
  - Inexistente confirmado por el servidor: `missing`, que lleva al onboarding.
  - Desde caché con `onboardingDone !== true`: `error`.
  - Cualquier otro caso: `ready`. Un perfil completo desde caché permite arrancar offline.
- **Concurrencia**: un contador (`seqRef`) descarta lecturas viejas. Un usuario nuevo resetea el perfil y pasa a `loading` en el mismo render; así nunca aparece el onboarding por un perfil todavía sin leer.
- **`updateProfile(data)`**: optimista (`setProfile` funcional) y después `saveUserProfile(uid, data)` con merge. Sin `catch` ni rollback (ver deuda).
- **`completeOnboarding(data)`**: relee el perfil. Si ya está completo, no escribe y lo adopta. Si no, escribe `{ ...data, onboardingDone: true }`. El onboarding (5 pasos, `BasicDataWizard`) le pasa solo `{ name, genero, fechaNacimiento, pesoKg, alturaCm }`.
- **Datos básicos** (`utils/basicProfile.js`), validados igual en el onboarding, la pantalla de datos faltantes y "Mis datos" de Configuración:

  | Campo | Regla | Se guarda como |
  |---|---|---|
  | `name` | no vacío (sin contar espacios) | texto recortado |
  | `genero` | `'femenino'` o `'masculino'` (`GENERO_VALUES`) | igual |
  | `fechaNacimiento` | fecha real `'YYYY-MM-DD'`, edad 13–100 (`AGE_MIN`, `AGE_MAX`) | igual |
  | `pesoKg` | número 30–250, hasta 1 decimal; acepta coma | número redondeado a 1 decimal |
  | `alturaCm` | entero 120–230 | número |

  - `calcAge(fecha, today)`: años cumplidos; resta uno si todavía no llegó el día y mes de este año (el 29/2 cumple el 1/3 en años no bisiestos). Fecha inválida o futura → `null`.
  - `missingBasicFields(profile)`: los campos de `BASIC_FIELDS` que no pasan su validación (ausente, fuera de rango o `genero: 'otro'`).
- **Pantalla de datos faltantes**: en `App.jsx`, después de `screenFor` y solo cuando da `app`. Si `missingBasicFields(profile)` no está vacío, muestra `MissingDataScreen` con esos campos y guarda con `updateProfile`. Como `updateProfile` es optimista, al guardar desaparece y no vuelve. `screenFor` y `loadProfileState` no cambiaron.
- **Valores por defecto** (los usuarios nuevos no tienen `nivel`, `diasSemana`, `objetivo` ni `lesiones`; `diasSemana` se elige en Configuración): `getWeeklyGoal` y la sugerencia diaria usan 3 días; `isBeginner(undefined)` = false. (`objetivo` ya no lo lee nada: el descanso depende del ejercicio, sección 28.) Cubierto por `profileDefaults.test.js`.
- **`textoGenero(genero, masc, fem, neutro)`**: `'masculino'` → masc, `'femenino'` → fem; `'otro'` (perfiles viejos) o sin dato → neutro (o masc si no se pasa). HeroPortada: "¡Bienvenido/a, N!" y "¡Hola, N!" con `'otro'`.

---

## 4. Historial: guardado, sincronización y lectura

Archivos: `context/WorkoutsContext.jsx` (estado único), `utils/workoutSave.js`, `utils/draftQueue.js`, `utils/workoutCache.js`, `utils/withTimeout.js`.

- **Guardar** (`saveWorkoutWithFallback`):
  1. Genera el ID y `createdAtMs`.
  2. Con `navigator.onLine`, intenta `setDoc` con tope de 8 s (`SAVE_TIMEOUT_MS`).
  3. Si no confirma o no hay red: `saveDraft` con el mismo ID (`_draftId`, `_pendingSync: true`, `_draftCreatedAt`) y devuelve `{ pending: true }`. El resumen dice "Guardado en tu dispositivo…".
  4. Si había conexión pero no confirmó, reintenta a los 20 s.
  5. Si ni el borrador local se puede escribir, se lanza `draft-storage-failed`: el wizard no se cierra y muestra "Reintentar".
- **Sincronizar** (`syncDrafts`): sube cada borrador con `setDoc` y su `_draftId` (tope de 15 s cada uno, `SYNC_WRITE_TIMEOUT_MS`) y lo saca de la cola solo si se confirmó.
  - Candado: una promesa por usuario (`inFlight`).
  - Se dispara al abrir, con `online`, con `visibilitychange`, después de cada guardado y a los 20 s de un guardado no confirmado.
- **Leer** (`loadWorkoutsSafely`): no toca caché ni estado si la lectura falla, tarda más de 30 s (`LOAD_TIMEOUT_MS`) o vuelve vacía desde el caché de Firestore cuando ya hay historial. Marca `loadError`.
  - El contador `loadSeq` descarta respuestas viejas.
  - `refresh()` lee como máximo una vez por minuto (`REFRESH_MIN_INTERVAL_MS = 60000`). Inicio lo llama al volver a primer plano y al cambiar el día (chequeo cada 60 s).
  - `forceReload()` relee al instante (importación en Configuración).
- **Componer la lista** (`composeWorkoutList`): borradores pendientes + `recent` (subidos en esta sesión que el servidor todavía no devolvió) + servidor, deduplicado por ID y ordenado con `compareWorkoutsDesc` (sección 1). Los workouts de `recent` llevan `createdAt` en ms (el mismo `createdAtMs` que se escribió, también al sincronizar un borrador) para ordenarse contra los del servidor del mismo día. `reconcileWithServer` limpia `recent`.
- **Caché** (`workouts_cache_{uid}`): servidor + recientes, sin borradores. `writeWorkoutCache` nunca lanza: si no entra, recorta a 300, luego a 100 y si no, borra la clave (`FALLBACK_SIZES`).
- **Cambio de usuario**: invalida las lecturas en vuelo y limpia `recent`.
- **Alias**: `WorkoutsContext` entrega `workouts` ya normalizados (sección 21).
- **Indicador "pendiente"**: `CloudUpload` gris en las vistas que listan workouts, si `_pendingSync`.

---

## 5. Entrenamiento en curso

`context/WorkoutDraftContext.jsx` + `utils/draftResolution.js`.

- **Local**: `workout_in_progress_{uid}` (`localStorage`).
  - `startedAt` y `startedDate` se fijan al crear el borrador y no cambian después; `updatedAt` cambia en cada `setDraft`.
  - Guarda `step`, `type`, `detail` (con flags de UI), `fatigue`, `notes`, `date`, `durationMin` y `durationTouched`.
- **Nube**: `data/workoutInProgress`, con debounce de 5 s (`CLOUD_DEBOUNCE_MS`). Se guarda de inmediato con `visibilitychange: hidden` y `pagehide`. Los errores de red se tragan.
- **Al abrir Inicio** (`resolveDraft`):
  - `pickNewerDraft(local, cloud)` elige por `updatedAt`.
  - `isDraftExpired`: borra sin preguntar si `updatedAt` tiene 7 días o más (`MAX_DRAFT_AGE_MS`).
  - `draftHasRealContent`: fuerza con al menos 1 ejercicio, o cardio/clase con algún dato. Si lo tiene, muestra el aviso "¿Continuás donde lo dejaste?" debajo del saludo del Inicio (ya no es un modal ni pasa por la cola de avisos), con Continuar y Descartar.
- **`clearDraft()`** (borra local y nube) se llama:
  - al guardar;
  - al cancelar;
  - al volver al paso 0;
  - al cerrar sesión;
  - al tocar "Descartar".
- **No confundir** con `workout_draft_{uid}` (cola offline de workouts ya terminados, sección 4).

---

## 6. Registro de fuerza: precarga y serie de progreso

`components/registro/FuerzaFlow.jsx`, `utils/progressSet.js`, `utils/exerciseUnit.js`.

- **`buildEntry(ex)`**: es el único punto que arma un ejercicio con series. Lo usan `addExercise`, `loadRoutine`, `useGeneratedRoutine`, `swapToAlt`, `replaceWithExercise` y `pendingGeneratedIds`.
  - **Sin historial**: 3 series de 10 reps (nivel A/B) o 12 (C/D), o de 30 s (`DEFAULT_SECS`) si `unit === 'secs'`. Peso vacío.
  - **Con historial**: la última sesión real TAL CUAL —mismas series, pesos y reps— (`getLastWeightsForExercise` → `exerciseSessions`: fecha y, a igual fecha, momento de creación), pasada por `selectPreloadSets`.
- **`selectPreloadSets`**: devuelve todas las series de la última sesión. Las sesiones viejas con series `isExtra` (la fila de progreso que se agregaba antes) se precargan completas: la marca se ignora y se quita. Ejemplo: 17×12 / 23×10 / 23×10 / 25×8 (extra) → las 4 series.
- **Nada modifica la precarga**: ni la descarga, ni el modo regreso, ni la fatiga. Única excepción: la baja automática después de un parate de 15+ días sin fuerza (sección 9).
- **Unidad** (`getExerciseUnit`): busca en este orden y no detecta por substring del nombre:
  1. `unit` del registro;
  2. catálogo por id;
  3. catálogo por nombre exacto, actual o anterior (sección 35);
  4. `'reps'`.
  - En `'secs'`: la columna dice "Seg", el peso es opcional y los segundos se guardan en `sets[].reps`.
  - Una alternativa `alt-…` que no está en el catálogo hereda la unidad del ejercicio original.
- **Serie de progreso (serie verde)**: la sugerencia se aplica SOBRE UNA SERIE QUE YA EXISTE; nunca se agrega una fila.
  - Cuando `getProgressionAdvice().suggest` trae `setIndex` (sección 7), `ExerciseCard` marca al montar esa serie de la precarga: `_progress = { weight, reps }` (las opciones, con `progressOptionsForSet` sobre los valores precargados) y `progressMarked: true` en el ejercicio. Una sola por ejercicio.
  - La serie se muestra en verde con los botones de las opciones que existan ("+ peso", "+ reps" o "+ seg").
  - **Tocar una opción** aplica sus valores a esa serie (`_opt` = la elegida; sigue en verde). **Editarla a mano** también vale.
  - **Sin tocarla**, la serie queda (y se guarda) con los valores precargados.
  - **Borrarla** la borra como a cualquier otra. `progressMarked` evita que la sugerencia pase a otra serie en esa sesión.
  - **Opciones** (`buildProgressOptions` / `progressOptionsForSet`, en `utils/progression.js`, reexportadas por `utils/progressSet.js`), calculadas desde la serie que recibe la sugerencia:
    - **+ peso**: `getNextWeight(peso de la serie)`; en modo regreso con regla relajada, `min(preGapLevel, max(siguiente, floorWeight(peso×1.10)))`. Reps = `clamp(Epley, repsMin, reps de la serie)`. Solo si el peso es estrictamente mayor (> 0).
    - **Escalera**: "+ peso" = el peso de la serie siguiente (W') con las reps más bajas de las series con W'.
    - **+ reps**: el mismo peso exacto y reps + 2 (`REPS_STEP`). No se ofrece si pasa de `REPS_CAP = 25`.
    - **En `'secs'`**: "+ seg" = mismo peso y +5 s (`SECS_STEP`); "+ peso" = peso mayor con `min(30, segundos)`.
    - **Peso corporal**: solo "+ reps".
  - **Regla no negociable**: nunca se sugiere un peso menor al de la serie que se progresa (en series fijas y escaleras, tampoco menor al de la serie anterior).
  - **Opción por defecto** (`defaultKey`): "+ peso" si `suggestType` es `'weight'` o `'weight_secs'`; si no, "+ reps"; si la elegida no es válida, la otra.
  - **"+ Serie"** (`addCommonSet`): agrega una serie común, copia de la última (mismo peso y reps), sin verde y sin `isExtra`.
- **Flags**:
  - Ya no se escribe `isExtra` (`cleanSetsForSave` lo quita). Las sesiones viejas que lo tienen se leen igual y se precargan completas.
  - `_progress`, `_opt`, `_suggested` y `_pending` (legacy) por serie, y `progressMarked` y `suggestionDismissed` (legacy) por ejercicio, son de UI: viven en el borrador y `stripSuggestedFlags` (`WorkoutWizard`) los quita al guardar; también garantiza `unit`. Las filas `_pending` de borradores viejos se descartan al guardar.
- **Líneas informativas** de `ExerciseCard`:
  - Sin historial: "💡 Primera vez…".
  - Modo regreso: "🔁 Volviendo a tu nivel (X kg)".
  - Sin sugerencia: "Objetivo: N reps por serie" (doble progresión) o "Objetivo: 6 reps en las series de 25 kg" (escalera: `repsMin` y `ladderWeight`).
  - Sugerencia sin opciones válidas: "✓ Mantené el peso, vas bien."
  - No hay aviso de lesión: `lesiones` / `lesionesYes` quedan en perfiles viejos y no los lee ni los escribe nada (`utils/lesiones.js` se eliminó el 17/12).
- **Descanso** y **pares**: sección 28 (`utils/superseries.js`). Duración `exData.restSecs ?? descansoPorDefecto(...)`.

- **Modos de carga**:
  - Pre-armada: builtin o propia.
  - Libre: `intercalateExercises` alterna inferior/superior por nivel y deja el core al final.
  - Generador inline: sección 14.
- **Alternativa**: toggle original ↔ alt con `originalExerciseId`; se busca el alt por nombre en el catálogo.
- **Cambiar**: filtra por `originalMuscle ?? muscle`.
- **Ejercicio propio**: `custom_${Date.now()}`, nivel C. Al montarse, FuerzaFlow solo **lee** los propios (`getCustomExercises`, con `.catch`: sin conexión sigue con la lista vacía) y nunca borra ninguno (`FuerzaFlow.test.js`).
- **Cronómetro de sesión**: `workout_start_ts` arranca con el primer ejercicio o con "Continuar". Header `sticky`; `Layout` usa `overflow-clip` en `/registro`.

---

## 7. Pesos y doble progresión

`utils/weights.js`, `utils/progression.js`.

- **Sin progresión en pliometría y movilidad**: `getProgressionAdvice` devuelve `{ hasHistory, suggest: false, noProgression: true }` si `hasProgression({ exerciseId, name })` es false (`resolveExerciseTipo`: campo propio, catálogo por id o por nombre exacto; por defecto 'fuerza'). FuerzaFlow no marca ninguna serie verde ni muestra "Objetivo…", "Mantené el peso…" ni el aviso de primera vez; "+ Serie" copia la última serie como en cualquier ejercicio. La precarga desde el historial (`buildEntry`) es la misma.
- **`STANDARD_WEIGHTS`** = `[1, 2, 2.5, 3, 4, 5, 6, 7, 7.5, 8, 9, 10, 12, 12.5, 14, 15, 16, 17.5, 18, 20, 22, 24, 25]`.
- **`getEquipCategory(equip)`**: devuelve `'bodyweight' | 'barra' | 'maquina' | 'libre'`. Usa una tabla de valores reales y, si no encuentra, un fallback por palabra clave (máquina/polea → maquina, "sin equipamiento" → bodyweight, `=== 'barra'` → barra, resto → libre).
- **`getLearnedWeights(exerciseId)`** (useWorkouts): pesos distintos > 0 usados en todo el historial, ordenados ascendente.
- **`getNextWeight(current, learned, cat)`**:
  1. Pool = aprendidos ∪ `STANDARD_WEIGHTS` (los estándar solo si `current ≤ 25`).
  2. Devuelve el menor candidato `> current` y `≤ max(current×1.25, current+2.5)`.
  3. Si no hay, usa `current + getTypicalStep(...)`: moda de las diferencias entre aprendidos consecutivos ≥ 50 % del actual, con ≥ 3 valores; en empate, la menor.
  4. Si tampoco, +5 para `maquina` y +2.5 para el resto.
- **`floorWeight(target, learned)`**: pool = aprendidos ∪ estándar. Devuelve el mayor `≤ target` si es `≥ target×0.85`; si no, `floor(target/2.5)×2.5`, con mínimo 1.
- **`applyDeloadMultiplier(w, learned)`** = `floorWeight(w×0.65, learned)`.
- **`REP_RANGES`**: A/B 6–10, C/D 10–15. `repsThreshold = max`, `repsMin = min`.
- **Epley**: `estimateRepsAtWeight(pw, pr, nw) = floor(30×(pw×(1+pr/30)/nw − 1) + 1e-9)`.
- **`getProgressionAdvice(...)`** mira las 2 últimas sesiones reales del ejercicio (las 2 primeras de `getLastWeightsForExercise`; con dos sesiones el mismo día, la creada después es la última). La sugerencia se aplica sobre una serie de la última sesión, que es la precarga (sección 6): nunca agrega una serie.
  1. **Series de aproximación** (`workingSetsStart`): en cada sesión, las series del PRINCIPIO con peso ≤ 80 % (`APPROACH_RATIO`) del más alto de esa sesión. No cuentan para el progreso ni reciben sugerencia; el resto son las **series de trabajo**. Ej.: 17·23·23 → aproximación 17, trabajo 23·23. Sin peso cargado no hay aproximación.
  2. **Forma de las series de trabajo** (`workingPattern`): `'fixed'` (todas con el mismo peso), `'ladder'` (de menor a mayor y la más pesada no está en todas) o `'mixed'` (cualquier otra, p. ej. 25·23·21).
  3. **Escalera en curso** (`'ladder'`, W' = el peso más alto): si en la última sesión TODAS las series con W' llegaron al mínimo del rango (`repsMin`: 6 en A/B, 10 en C/D), se sugiere subir a W' la ÚLTIMA serie de trabajo que todavía tiene menos peso, con las reps más bajas de las series con W'. Alcanza 1 sesión (también fuera del modo regreso). Si no llegaron, no hay sugerencia (`ladderWeight` y `repsMin` arman el "Objetivo"). Ej.: 23·23·25 con 25×6 → la 2ª pasa a 25×6; 23·25·25 → la 1ª; con 25×5 → nada.
  4. **Doble progresión** (`'fixed'` y `'mixed'`): `currentWeight` = peso promedio de las series de trabajo de la última sesión; `nextWeight = getNextWeight(currentWeight)`.
     - **`getJumpRepBonus(cur, next)`**: salto ≤ 15 % → +0; ≤ 25 % → +2; mayor → +4. Devuelve 0 si algún peso es 0.
     - `effectiveThreshold = repsThreshold + jumpBonus`. Sugiere si en las **2** últimas sesiones el promedio de reps de las series de trabajo llegó a `effectiveThreshold` con el mismo peso (diferencia < 0,5 kg). Modo regreso: alcanza la última sesión, sin bono (sección 8).
     - La sugerencia va en la ÚLTIMA serie de trabajo. Cuando una escalera completa W' en todas las series, vuelve esta regla (hacen falta 2 sesiones con todas en W').
     - **Peso corporal** (`bodyweight` y peso 0): `suggestType: 'reps'` ("+ reps" sobre la última serie).
  5. **`'secs'`**: sin `REP_RANGES`, bono ni Epley; promedios sobre las series de trabajo; la sugerencia va en la última serie.
     - Por defecto `suggestType: 'secs'`, `addSecs: 5`.
     - Con peso y promedio ≥ 60 s (`SECS_WEIGHT_TARGET`) en las 2 últimas sesiones al mismo peso: `'weight_secs'`, siguiente peso y `resetSecs: 30` (`SECS_RESET`).
     - Sin peso, nunca sugiere subir peso.
     - Con una sola sesión ya sugiere +5 s; si la última tuvo 0 s, no sugiere nada.
  6. **Series sin orden** (`'mixed'`, p. ej. 25·23·21): en `progressOptionsForSet`, "+ peso" sube la serie al menos hasta el peso de la serie de trabajo anterior (21 → 23, aunque `getNextWeight(21)` dé menos), con reps por Epley entre `repsMin` y las de la serie. Nunca por debajo de la anterior.
  7. **Freno por esfuerzo**: noveno parámetro `opciones = { ultimoEsfuerzo }`, con `esfuerzoUltimaFuerza(workouts, today)` (la última sesión de fuerza real hasta hoy, cualquier ejercicio: `readEsfuerzo` = `rpe` y, si no hay, `fatigue`). Si es ≥ 9 (`FRENO_ESFUERZO`, `hayFreno`): sin "+ peso" (`options.weight = null`, `defaultKey` 'reps' o null), `suggestType` 'weight' → 'reps' y 'weight_secs' → 'secs' (`addSecs: 5`), sin `newWeight`; `freno: true` y `frenado: true` si había "+ peso" para ofrecer. `progressOptionsForSet` respeta `advice.freno` (la serie verde del registro tampoco ofrece "+ peso"). `ExerciseCard` muestra `TEXTO_FRENO` ("Tu última sesión fue muy exigente: hoy sumá repeticiones") cuando `frenado`. Con 8 o sin dato no frena. FuerzaFlow calcula `ultimoEsfuerzo` una vez por render.
  - Expone `hasHistory`, `suggest`, `suggestType`, `pattern`, `workingStart`, `newWeight`, `effectiveThreshold`, `jumpBonus`, `nextWeight`, `repsMin`, `repsThreshold`, `ladderWeight`, `returnActive`, `preGapLevel`, `useReturnRule`, y además **`setIndex`** (a qué serie de la precarga se aplica; null si no hay opción válida) y **`options`** (`{ weight, reps, defaultKey }`, los valores de cada opción).
  - Tests: `utils/esfuerzoFuerza.test.js` (esfuerzo en fuerza, fatigue vieja, freno con 9 y 10 y sin freno con 8, 25·23·21, listos para subir), `utils/progression.test.js` (aproximación, escalera, doble progresión, bono, regreso, peso corporal, segundos, "+ Serie" y la regla de no bajar el peso), `utils/progressSet.test.js` y `components/registro/FuerzaFlow.test.js` (serie verde sin filas nuevas).

---

## 8. Modo regreso (por ejercicio)

`utils/reentry.js` → `getReturnState(exerciseSessions, today, inactividad)`. Es un detector y no toca la precarga. Ordena las sesiones con `compareWorkoutsDesc` (sección 1).

- **Detección**:
  1. Ordena las sesiones por fecha desc y busca el gap más reciente de **14 días o más** entre sesiones consecutivas.
  2. Hace falta al menos una sesión posterior al gap.
  3. `preGapLevel` = el mayor peso de la última serie en la sesión justo antes del gap y hasta 2 sesiones anteriores.
- **Activo**: si `preGapLevel > 0` y el peso máximo de la última sesión es `< preGapLevel`. Se desactiva solo al alcanzarlo.
- **`motivo`**: el de `profile.inactividad`, solo si su fecha cae dentro del parate.
- **Efecto en `getProgressionAdvice`**, si el motivo **no** es enfermedad o lesión:
  - alcanza con **1** sesión en el umbral;
  - `jumpBonus = 0`;
  - `newWeight = min(preGapLevel, max(getNextWeight(cur), floorWeight(cur×1.10)))`.
- **Con enfermedad o lesión**: rige la regla normal de 2 sesiones (con bono). Igual muestra la línea "Volviendo a tu nivel".
- **`'secs'`**: no usa la regla de 1 sesión; solo topa el peso en `preGapLevel`.

---

## 9. Baja automática de pesos después de un parate

`utils/returnRoutine.js` (`bajaPorParate`, `textoBaja`, `reduceWeight`), aplicada en `FuerzaFlow.buildEntry`. Además, en el Inicio, la **rutina de regreso** (más abajo).

- **Disparo** (`getReturnTrigger`): pasaron `RETURN_MIN_DAYS = 15` días o más desde el último workout `type === 'fuerza'` (de cualquier ejercicio), ignorando fechas futuras. Cardio, clase y tabata no cuentan. Sin ningún workout de fuerza, no se dispara.
  - Un ejercicio que no se hace hace un mes NO baja si hubo otra sesión de fuerza en los últimos 14 días: el parate es de la fuerza, no del ejercicio.
- **Porcentaje** (`getReturnReductionPct`, el mismo de la rutina de regreso):

  | Días desde el último fuerza | Base |
  |---|---|
  | 15–28 | 10 % |
  | 29–56 | 15 % |
  | 57 o más | 20 % |

  - +5 si `nivel` empieza con "principiante" (`isBeginner`).
  - +5 si `inactividad.motivo` es enfermedad o lesión y `inactividad.lastWorkoutDate >= lastStrengthDate`.
  - Máximo 30 %.
- **Aplicación**: `bajaPorParate({ workouts, today, profile })` → `{ days, pct, lastStrengthDate }` o `null`. `buildEntry` = `buildEntryBase` (la precarga de siempre) y, con baja, cada serie pasa por `reduceWeight` = `min(w, floorWeight(w×(1−pct/100)))`. Series y reps no cambian; peso vacío o 0 queda igual. Vale para todo lo que se arma con `buildEntry`: generador y sugerencia del día (`pendingGeneratedIds`), pre-armadas, "Agregar ejercicio" y "Cambiar".
- **Cartel** arriba del registro (`role="status"`): "🔁 Volvés después de N días: bajamos los pesos un X %". Los pesos se editan como siempre.
- **Solo la primera sesión**: al guardarla, el último fuerza pasa a ser de hoy y la siguiente ya no baja.
- **Independiente** del modo regreso de la progresión (sección 8, `getReturnState`) y del aviso de inactividad (sección 10), que no cambian.
- Los workouts viejos pueden tener `regreso: true, regresoPct` (ya no se escriben).

**Rutina de regreso** (`buildReturnSuggestion({ workouts, today, neverIds, evitarEspalda })`): con el mismo disparo, la sugerencia del día pasa a ser un full body de 5 ejercicios: `{ type: 'regreso', daysSince, lastStrengthDate, generatedIds, muscles }`. Si no se pudo armar ninguno, `null` y sigue la sugerencia normal. No baja pesos por su cuenta: "Empezar" deja los ids en el borrador y los baja el registro, una sola vez.

- **Ejercicios**: solo de tipo 'fuerza' (el pool de `pickSlotMuscles` y el del generador los filtran). `generateRoutine` con `equip: 'Gym completo'`, `neverIds`, `referenceDate = lastStrengthDate` y `patternsByMuscle`. Un ejercicio A/B por hueco:

  | Hueco | Músculo | Patrones |
  |---|---|---|
  | Rodilla | Cuádriceps | `sentadilla`, `zancada` |
  | Cadera posterior | Isquios o Glúteos | `bisagra`, `empuje_cadera` |
  | Empuje | Pecho u Hombros | `empuje_horizontal`/`empuje_vertical` (Pecho); `empuje_vertical` (Hombros) |
  | Tracción | Espalda | `traccion_vertical`, `traccion_horizontal` |
  | Core | Abdominales o Core & Estabilidad | `core_flexion`, `core_antiextension`, `core_rotacion`, `carga` |

  Entre dos músculos posibles gana el de mayor `historyScore`; en empate, el primero.
- **"Hoy no"**: guarda `regreso_dismissed_{uid}` = hoy y ese día se muestra la sugerencia normal (`skipReturn`).

---

## 10. Aviso de inactividad

`computeInactivityInfo` en `Inicio.jsx`, `utils/inactivity.js`.

- **Cuándo aparece**: hay workouts reales y `daysSince(lastRealDate) ≥ 14` (`INACTIVITY_THRESHOLD_DAYS`).
  - `lastRealDate` = la fecha máxima, calculada con `reduce`.
  - No se repite si `profile.inactividad.lastWorkoutDate === lastRealDate`: una vez por parate.
- **Modal**: "Hace N días que no entrenás. ¿Qué pasó?" con 🤒 Enfermedad, 🤕 Lesión, 😮‍💨 Estrés, 🏖️ Descanso.
  - Lesión muestra antes un aviso de consultar a un profesional.
  - Cerrar sin elegir guarda `'sin_respuesta'`.
  - Guarda `{ motivo, lastWorkoutDate, days, answeredAt }` con `updateProfile`.
- **Alcance**: solo informativo. No toca la racha. El motivo lo leen el modo regreso y la baja automática de pesos.

---

## 11. Semana de descarga

- **Activación**: 100 % manual, en Configuración (`settings.deloadActive`). Activarla o desactivarla solo cambia ese campo.
- **Cuándo se sugiere**: `getFatigueStatus(workouts).high` (sección 18), mostrado en Configuración, Progreso (BodyBlock) y `useDeload.shouldSuggestDeload`.
- **Efecto**: no cambia precargas. Muestra un banner en Inicio y, en cada `ExerciseCard`, "Semana de descarga: probá con ~X kg" = `applyDeloadMultiplier(peso máximo precargado)`. Clase muestra un aviso (Cardio no).
- **Workouts guardados**: llevan `deload: true` y la tarjeta Fuerza de Progreso no los compara.

---

## 12. Duración de la sesión de fuerza

`utils/sessionDuration.js` y el paso de guardado de `WorkoutWizard`.

- **Precarga** (`getDurationPreload`): el campo "Duración (min)" se precarga con `round(segundos/60)` del cronómetro solo si se cumple todo esto:
  - el cronómetro marca entre 5 min y 4 h, ambos incluidos (`MIN_PRELOAD_SECONDS`, `MAX_PRELOAD_SECONDS`);
  - el inicio no es futuro;
  - la fecha del workout es hoy.

  No se vuelve a pisar si el usuario ya tocó el campo (`durationTouched`).
- **Guardado** (`durationSecondsFromMinutes`): `round(min×60)`. Da `null` si el campo está vacío, no es numérico, es ≤ 0 o supera 1440 min (`MAX_DURATION_MIN`). La clave se escribe siempre.
- **Lectura** (`getSessionDurationSeconds`): devuelve > 0 o `null`. Sin duración el workout no suma tiempo. No hubo migración.

---

## 13. Cardio y clase

`components/registro/CardioFlow.jsx`, `ClaseFlow.jsx`, `RpeInput.jsx`, `utils/cardio.js`, `utils/optionalFields.js`.

- **Cardio, carga de datos**:
  - Actividades (`ACTIVITIES`): Running, Caminata, Rollers, Trekking, Bici, Tenis, o "otra" con texto libre.
  - Tiempo en h : m : s; minutos y segundos limitados a 0–59. Distancia en km.
  - Ritmo en vivo (`formatPace(computePace(...))`). Para Bici, velocidad `computeSpeedKmh`.
- **Cardio, al guardar**:
  - `durationSeconds = toSeconds(h,m,s)` o `null`.
  - `tiempo = round(seg/60)`.
  - `paceSecondsPerKm` y `ritmo` ('m:ss') solo si el ritmo es ≤ 3600 s/km; si no, `null`.
- **Compatibilidad**: los cardios viejos se leen con `getEffectiveDurationSeconds` (`durationSeconds` o `tiempo×60`) y `getEffectivePaceSecondsPerKm`.
- **Tipo de salida** (`runType`, solo Running, opcional): chips con el estilo del selector de actividades, en el paso de detalle. Tocar el elegido lo quita.

  | Valor | Etiqueta |
  |---|---|
  | `suave` | Rodaje suave |
  | `larga` | Salida larga |
  | `regenerativo` | Regenerativo |
  | `tempo` | Tempo / umbral |
  | `intervalos` | Intervalos |
  | `ritmo_carrera` | Ritmo de carrera |
  | `competencia` | Carrera / competencia |

  Al guardar, `runTypeToSave(detail.runType, detail.activity)`: si la actividad no es Running (aunque el borrador haya quedado con un valor), `null`.
- **Esfuerzo de la sesión** (`rpe`, opcional): en cardio y clase, `RpeInput` en el paso de detalle; en fuerza, en el paso final en lugar de `FatigueInput` (`detail.rpe`, así viaja en el borrador). Mismo componente y textos, mismo estilo que `FatigueInput` (botones 1–10, "Sin marcar", "Quitar marca"). Guía según el valor (`rpeGuide`): 1-2 Muy fácil · 3-4 Fácil: podés hablar en frases completas · 5-7 Moderado a exigente: hablás con frases cortas · 8-9 Muy duro: solo palabras sueltas · 10 Máximo. Al guardar, `rpeToSave` (entero 1–10 o `null`).
- **`rpe` y `fatigue`**: `fatigue` ("Cansancio general", `FatigueInput`, paso final) se sigue pidiendo en cardio y clase; en fuerza ya no (se guarda `null`, salvo un borrador viejo que lo traiga). Para los cálculos, `readEsfuerzo(w)` (optionalFields) / `esfuerzoDe(w)` (progressStats) = `rpe` y, si no hay, `fatigue`: así los workouts viejos se siguen leyendo. Lo usan `getFatigueStatus`, el esfuerzo de `progressView` (promedios, informe del mes), el resumen semanal del Inicio ("Esfuerzo promedio"), `getLastFatigueForExercise` y el freno de la progresión. Los textos de Configuración e Inicio dicen "esfuerzo" en lugar de "cansancio".
- **Guardado**: `sessionExtrasToSave(type, detail)` → cardio `{ runType, rpe }`, clase y fuerza `{ rpe }`. Los dos viven en `detail`, así que el borrador en curso (`WorkoutDraftContext`) los guarda y restaura con el resto del detalle.
- **Lectura**: `readRunType(w)` y `readRpe(w)` devuelven `null` en workouts viejos o con valores inválidos. Se muestran solo si existen: Historial (`MonthCalendar`), detalle del día en Inicio (`WeekCalendar`) y resumen post-guardado (`WorkoutSummary`): el tipo de salida junto al cardio y "Esfuerzo N/10". No hay edición de workouts guardados (sección 23).
- **Clase**: `CLASES` = Strong, HIIT, Funcional, Hyrox, Crossfit, u "otra" con texto libre. `duracion` en minutos o `null`.
- **Helpers**:
  - `formatDuration`: "h:mm:ss" o "mm:ss".
  - `formatPace`: "m:ss /km"; "—" si no hay dato o supera 60 min/km.
  - `computeSpeedKmh`: "xx,x".

---

## 14. Generador de rutinas

`utils/routineGenerator.js`. Lo usan `GeneradorTab`, el modo Generador de `FuerzaFlow`, la sugerencia del día y la rutina de regreso.

`generateRoutine({ muscles, blocks?, count, equip, workouts, regenerate, neverIds?, patternsByMuscle?, referenceDate?, evitarEspalda? })`. `generateRoutineDetailed` agrega `{ requested, entries }` y `routineNotices(result, equip)` arma los avisos.

- **Solo fuerza**: el pool del generador, de los bloques y de ✨ Sugerencia es `exercises.filter(isStrengthExercise)` (`getExerciseTipo(ex) === 'fuerza'`, `utils/exerciseTipo.js`). Pliometría y movilidad nunca salen. `generateRoutineDetailed` y `suggestNextExercise` descartan el músculo "Movilidad" (`isTrainedMuscle`); el selector del Generador usa `STRENGTH_MUSCLE_GROUPS`. Tests: `exerciseTipoRoutines.test.js`.
- **Etiquetas del catálogo**: `pattern` (25 valores: 23 de fuerza más `salto` y `movilidad`), `unilateral` y `level` (A compuesto pesado, B compuesto secundario, C aislado, D core).
  - `PATTERN_REGION`: inferior, superior o core; `salto` → inferior, `movilidad` → movilidad.
  - `PATTERN_ZONE`: rodilla, posterior, abductores, aductores, gemelos, empuje, tracción o core; `salto` → pliometria, `movilidad` → movilidad. Los dos patrones nuevos solo existen para que todo patrón tenga región y zona: no los usa ningún generador.
- **Excluidos** (`excludedIds(neverIds, evitarEspalda)`): `neverIds` ("Ejercicios que no hacés") y, con `evitarEspalda`, los `CARGA_LUMBAR_IDS` (carga externa alta sobre la columna: `cua_01`, `isq_01`, `glut_03`, `esp_02`, `cor_05` y `cor_06`). `GeneradorTab`, `FuerzaFlow` (generador inline y ✨ Sugerencia) y la sugerencia del día los toman de `hooks/useExclusiones.js`:
  - `nunca` / `neverIds`: lectura de `data/never`. Si falla, se genera igual y en pantalla se avisa (`ERROR_EXCLUSIONES`); en Configuración no se puede editar hasta reintentar, porque guardar reescribe la lista entera.
  - `evitarEspalda`: `settings.evitarEspalda` o, si nunca se tocó, lo elegido en el cuestionario del plan (sección 25).
  - Las rutinas prearmadas y propias que se cargan a mano no se filtran.
- **`historyScore`**: sesiones de fuerza con ese ejercicio en los 56 días anteriores a `referenceDate` (por defecto, hoy).
- **Reparto de `count`**: `floor(count/bloques)` a cada bloque y el resto, de a 1, a los primeros. Los grupos van antes que los músculos sueltos. Un pool agotado deja la cuota incompleta y no se redistribuye.
- **Músculo suelto**:
  - **Principal**: nivel A (si no hay, B) con `pattern` nuevo, el de mayor `historyScore`. Sigue el historial incluso al regenerar.
  - **Accesorios**: B → C → A → D con `pattern` nuevo; con `regenerate`, al azar.
  - Si no queda un patrón nuevo, se permite repetir. Nunca se repite un `id`.
  - Sin A/B (Core & Estabilidad, o "Solo básico"), se arma solo con accesorios.
- **Grupos** (`MUSCLE_BLOCKS`), plantillas de 6 huecos en orden:

  | Grupo | Huecos |
  |---|---|
  | Piernas | sentadilla (Cuádriceps) → bisagra (Isquios/Glúteos) → empuje_cadera (Glúteos) → zancada → curl_femoral/extension_rodilla → abduccion/aduccion/gemelos |
  | Tracción | traccion_vertical → traccion_horizontal → biceps → traccion_horizontal → deltoides_posterior → biceps |
  | Empuje | empuje_horizontal → empuje_vertical → triceps → aperturas → elevacion_lateral → triceps |
  | Brazos | empuje_vertical → biceps → triceps → elevacion_lateral → biceps → triceps |

  - `pickForBlock`: los primeros *k* huecos que se puedan cubrir, con el mejor nivel A → B → C → D y luego mayor `historyScore`. Un hueco sin candidatos se salta; si se piden más ejercicios que huecos, recorre la plantilla otra vez.
  - Al regenerar, los huecos 1 y 2 siguen el historial y el resto se sortea.
  - `repairBlockPicks`: si el conjunto no admite un orden válido, cambia un accesorio del mismo hueco.
- **Orden** (`orderRoutine`):
  - Tiers: A = 0, B = 1, C/D = 2, core = 3 (siempre al final, como segmento aparte).
  - Reglas duras (`hardRulesOk`, también las usa ✨ Sugerencia): distinto `pattern` entre ejercicios consecutivos, nunca dos con `cargaEspaldaBaja` seguidos y nunca dos unilaterales de región inferior seguidos. `repairBlockPicks` y el backtracking las tienen en cuenta.
  - Reglas blandas, en este orden, solo a igual tier: alternar `PATTERN_ZONE`; después, el mismo equipamiento que el ejercicio anterior (`sameEquip`: `equip` sin mayúsculas, acentos ni espacios de más; vacío nunca coincide), para no cambiar de lugar en el gimnasio; después, el orden de músculos elegido.
  - Usa backtracking. Si no existe un orden válido (músculos con un solo patrón: Abductores, Gemelos, Tríceps, Bíceps), ordena por prioridad sin garantía.
- **Equipamiento**:
  - `Gym completo` (en pantalla "Máquinas"; `EQUIP_OPTIONS` mapea valor ↔ etiqueta): todo el catálogo.
  - `Solo básico` (`isBasicEquip`): `equip` normalizado (minúsculas, sin acentos), comparado por palabra en singular y plural. Palabras básicas: `sin` (cualquier "Sin ..."), `mancuerna`, `banda`, `tobillera`, `banco`, `step`, `escalón`, `cajón`, `kettlebell`, `fitball` y `pared`. "Banco romano" no es básico.
    - Opciones separadas por "/" o ",": pasa si al menos una es básica ("Barra/Mancuerna").
    - Partes unidas con "+" dentro de una opción: la opción es básica solo si todas sus partes lo son. "Banco + Mancuernas" y "Cajón / Cajón + Mancuernas" sí; "Banco + Barra" y "Barra + soporte landmine" no.
    - Pasan 70 de los 92 de fuerza. Quedan fuera Press de Banca, Hiperextensiones, Landmine RDL y todo lo de barra, polea y máquina (y Disco, Soga, Rueda abdominal).
  - No se usa `profile.equipamiento`.
- **UI** (las dos pantallas iguales):
  - Valores por defecto: cantidad 4 y "Máquinas" (`'Gym completo'`).
  - Grupos multi-selección; un grupo deshabilita los chips de sus músculos.
  - Cantidad 3–6 sin grupos (`GENERATOR_MAX_COUNT`) y 3–8 con grupos; al quitar el último grupo, 7 u 8 pasa a 6.
  - Nombre: `nombreSesion(ejercicios generados)` (sección 20). Reemplaza a "Generada: " + los 2 primeros bloques (`generatorRoutineName`, borrado). Pre-armadas y rutinas guardadas con nombre no cambian.
  - **Avisos**: "Con Solo básico no hay ejercicios para X.", "Con N ejercicios no entra X…" o "Se generaron N de M…".
  - Punto ámbar de músculo reciente: 72 h en GeneradorTab y 48 h en FuerzaFlow.
- **Pool**: solo el catálogo base. Los ejercicios propios no entran porque no tienen `pattern`.
- **Uso de lo generado**: guarda `pendingGeneratedIds` en el borrador; `FuerzaFlow` los arma con `buildEntry`.
- **✨ Sugerencia** (`suggestNextExercise({ muscles, currentExercises, workouts, excludeIds })`, modo libre). Devuelve `{ exercise, reason }` o `null`:
  1. Músculo objetivo = el elegible con menos ejercicios en la sesión. Core solo entra si los no-core ya tienen 2 o más.
  2. Sin un A/B de ese músculo, sugiere el principal (A, si no hay, B). Si ya lo tiene, un accesorio con patrón nuevo (B → C → A → D).
  3. Prioridad entre candidatos: cumple las reglas duras con el último ejercicio > patrón nuevo > otra zona > `historyScore` > mismo equipamiento que el último (desempate) > azar. Con `evitarEspalda`, los `cargaLumbar` no se sugieren.
  4. "Otra" acumula `excludeIds`.

---

## 15. Inicio: orden, días de la semana, sugerencia del día y anillo

`pages/Inicio.jsx`; componentes en `components/inicio/`.

- **Orden** (`InicioBloques`, cada bloque con `data-bloque`): saludo (+ aviso del borrador justo debajo, + banner de descarga) → anillo y racha → frase del día → días de la semana → sugerencia del día → último entrenamiento. El resumen de los lunes es un modal.
- **Aviso del borrador**: `resolveDraft()` al montar; si hay borrador con contenido, `AvisoBorrador` debajo del saludo (Continuar → `/registro`; Descartar → `clearDraft()`). En la cola de `homeNotices` el candidato `draft` queda siempre en `false`.
- **Anillo** (`AnilloSemana`): días distintos entrenados esta semana sobre `getWeeklyGoal(profile)` (Configuración → "Días por semana"; 3 si no se eligió).
- **Días de la semana** (`WeekCalendar`): L a D con el número de día; los días con algún entrenamiento real (fuerza, cardio, clase o tabata) llevan un círculo verde `#40916C` con tilde; hoy, un aro violeta. No muestra nada planificado. ‹ › pasan a semanas anteriores (nunca futuras). Tocar un día con tilde abre un modal con `WorkoutDetailBlock` de cada entrenamiento (`entrenamientosDelDia`, orden cronológico).
- **`WorkoutDetailBlock`** (`DiaDetalle.jsx`): en fuerza suma "Músculos: …" (`musculosDe`: `muscleGroups` o `workoutMuscleGroups`, sin Movilidad).
- **Último entrenamiento** (`UltimoEntrenamiento`): la tarjeta es un botón (`aria-expanded`); abierta muestra `WorkoutDetailBlock` de cada entrenamiento de la fecha más reciente (los dos si hubo dos). El link "ver nota" se quitó: la nota aparece en el detalle.

**Sugerencia del día** (`utils/dailySuggestion.js` → `computeDailySuggestion({ workouts, profile, today, neverIds, evitarEspalda, skipReturn })`, `hooks/useDailySuggestion.js`, `DailySuggestionCard.jsx`). Es pura, trabaja sobre el historial en memoria y usa solo `REAL_WORKOUT_TYPES`.

1. Ya entrenó hoy → `{ type: 'trained_today' }`.
2. Rutina de regreso (sección 9), salvo `skipReturn`.
3. **Descanso** → `{ type: 'descanso', sub }`, si se cumple alguna de estas:
   - los días distintos entrenados de lunes a ayer ya llegan a `getWeeklyGoal(profile)` (`diasSemana`, o 3);
   - entrenó ayer, anteayer y hace 3 días.
4. **Cardio** → `{ type: 'cardio' }`, contando de lunes a ayer (clase cuenta como cardio), si se cumple alguna de estas:
   - `cardioCount === 0 && fuerzaCount >= 2`;
   - `cardioCount === 1 && 7 − getDay() ≤ 2` (`getDay()` con domingo = 0: vale viernes y sábado).
5. **Fuerza** (`pickStrengthSuggestion`):
   - Candidatos: `LOWER = [Glúteos, Isquios, Cuádriceps]` y `UPPER = [Espalda, Pecho, Hombros]`.
   - Excluye los músculos de sesiones de fuerza de ayer o anteayer (`musclesOfWorkout`: `originalMuscle ?? muscle` y `muscleGroups`, sin "Movilidad"; la pliometría cuenta con su músculo).
   - Orden: `weekCount` asc (días de esta semana con ese músculo) → `daysSince` desc (tope 14; nunca entrenado = 14) → orden fijo.
   - Elige el mejor LOWER y el mejor UPPER; si un lado está vacío, los 2 mejores del otro.
   - Con menos de 2 elegibles → descanso ("Tus músculos se están recuperando…").
   - Busca una rutina pre-armada cuyo `muscles` incluya los 2 y que no tenga ningún músculo reciente ni un ejercicio excluido; gana la de menos músculos extra → `{ type: 'fuerza', routineId, routineName, muscles, reason }`.
   - Si no hay, genera con `generateRoutine({ muscles, count: max(5, minCount), equip: 'Gym completo', neverIds, evitarEspalda })` → `{ type: 'fuerza', generatedIds, title: 'M1 + M2', muscles, reason }`.
   - `reason`: por músculo, "M: 0 veces esta semana" o "M: N días sin entrenar", unidos con " · ".
   - Sin ningún entrenamiento: misma lógica (Glúteos + Espalda generada) más `sub: '¡Tu primer entrenamiento! 💜'`.

- **Caché** (`getCachedDailySuggestion`): `daily_suggestion_{uid}` = `{ clave, suggestion }`; la clave junta fecha, cantidad de workouts reales, "Hoy no", días por semana y excluidos. Si algo cambia, se recalcula. Mientras carga la lista de excluidos muestra "Buscando tu sugerencia del día…"; si esa lista falló, sugiere igual, avisa con "Reintentar" y no guarda.
- **"Empezar"**:
  - con `routineId` → `/registro` con `state: { type: 'fuerza', routineId }`;
  - con `generatedIds` → borrador con `pendingGeneratedIds`;
  - con cardio → `state: { type: 'cardio' }`.
- **Alternativa de fuerza** (`computeStrengthAlternative`): solo si la sugerencia es cardio o descanso (`canOfferStrengthAlternative`).
  - Aplica el paso 5 sin los chequeos 3 y 4, con mínimo 5 ejercicios (`STRENGTH_MIN_EXERCISES`).
  - Con un solo músculo elegible, genera solo con ese. Con ninguno → `{ type: 'none' }` ("Entrenaste todos los grupos en los últimos 2 días…").
  - Caché propio: `daily_strength_alt_{uid}` = `{ date, realCount, exclusiones, suggestion }`.
  - En la tarjeta: botón outline "Rutina de Fuerza" y "← Volver a la sugerencia".
- **Tests**: `dailySuggestion.test.js`, `dailySuggestionAlt.test.js`, `dailySuggestionExcluidos.test.js`, `WeekCalendar.test.js`, `pages/Inicio.test.js`.

---

## 16. Racha y avisos de Inicio

- **`computeStreak(workouts, semanasJustificadas = {}, today, minimos = {})`** (`utils/streak.js`, vía `hooks/useStreak.js`). Recorre las semanas desde la del primer workout real hasta la en curso, con los días distintos de entrenamiento real de cada una (`diasPorSemana`):
  - **Mínimo de la semana** (`minimoSemana(minimos, lunes)`): 3 (`STREAK_MIN_DAYS`). Las semanas que tuvieron plan conservan el suyo, `min(3, planificadas)`, para que ninguna racha vieja cambie (`minimosRacha`, sección 25). No depende de "Días por semana": con 1 o 2 días elegidos, la racha igual pide 3.
  - **Mínimo 0** (semana que tuvo plan sin sesiones planificadas): neutra, no suma ni corta.
  - **Días ≥ mínimo**: +1 y reinicia la cuenta de justificadas.
  - **Días < mínimo** (0, 1 o 2): corta (`current = 0`; la racha pasa a `history` si era ≥ 1). Ya no hay semanas neutras de 1 o 2 días.
  - **Justificada** (`viaje`, `enfermedad` o `lesion` en `semanasJustificadas`, solo las guardadas antes: la app ya no pide motivos): no corta, hasta 3 seguidas; la 4.ª corta (`motivo: 'cuarta_justificada'`); `otro` no justifica.
  - **Semana en curso**: nunca corta; suma recién al llegar a su mínimo. Las fechas futuras se ignoran.
  - Todo el historial se recalcula con la regla (no hay nada guardado): el récord puede bajar, porque una racha vieja que pasaba por semanas de 1 o 2 días (antes neutras) ahora se corta ahí.
  - Devuelve `{ current, record, history[{ inicio, fin, semanas, corte, motivo }], currentInicio, currentFin }`.
- **`semanaEnCurso(workouts, today, minimos)`**: `{ lunes, dias, minimo, cumplida }`. `useStreak` devuelve `fuegoEncendido = current > 0 && cumplida` (y `cumplidas` = `computeSemanasCumplidas`).
- **`listStreaks(streak, today)`** (`utils/streakView.js`): las cortadas + la en curso (si `current ≥ 1`), por semanas desc; en empate, la más reciente. Lo usan el dorso de Inicio (top 3) y el podio de Progreso.
- **`getStreakMessage`**:
  - `current === record`: "Estás en tu mejor racha…".
  - `0 < current < record`: "Tu récord es de X semanas. Estás a N de igualarlo."
  - `current === 0`: "Ya lograste X semanas seguidas…".
- **Tarjeta "Racha semanal"** (`WeeklyStreakCard`, 140 px = `STREAK_CARD_HEIGHT`):
  - Frente (igual en Inicio y Progreso): "Racha semanal" + `🔥 current`, centrados, sin texto debajo. **Fuego apagado** (`encendido={fuegoEncendido}`): mientras la semana en curso no llegó a su mínimo, o con racha 0, el 🔥 lleva `grayscale opacity-40` (`data-fuego="apagado"`); el número es el mismo. El récord se ve en el dorso de Inicio ("Tus mejores rachas") y, en Progreso, en el historial de rachas.
  - Dorso en Inicio (`BestStreaksBack`): las 3 mejores rachas + "{total} semanas cumplidas en total".
  - Dorso en Progreso (`MonthSummaryBack`): `computeMonthSummary`.
- **`computeSemanasCumplidas(workouts, today, minimos)`** (`progressStats`; antes `computeWeeklyStreak3Plus`, en `useWorkouts`; ahora lo calcula `useStreak`): total histórico de semanas que llegaron a su mínimo (`minimoSemana`, el mismo de la racha; mínimo 0 no cuenta). No es consecutivo, nunca baja por un parate y la semana en curso suma al llegar a su mínimo. Devuelve también `minDays`, `currentWeekDays` y `currentWeekCounts` de la semana en curso.
- **`computeMonthSummary`**:
  - Días por semana = días distintos del mes / (día del mes / 7), con 1 decimal.
  - % por tipo sobre workouts, repartido por resto mayor para que sume 100.
  - "Otros" aparece solo si existe.
  - Mes vacío → `empty`.
- **Aviso de racha cortada** (`getCutNotice`): sobre la racha cortada más reciente, si su `corte` es la semana pasada (`CUT_NOTICE_LOOKBACK = 1`; la en curso nunca corta) y `fin !== profile.ultimoCorteVisto`. Una semana de 1 o 2 días también corta y avisa; un corte más viejo, que aparece solo por recalcular el historial con la regla nueva, no avisa. Al cerrarlo se guarda `ultimoCorteVisto = fin`.
- **Cola de avisos** (`utils/homeNotices.js`):
  - Prioridad: racha cortada > inactividad > resumen semanal (el borrador en curso ya no es modal: va como aviso debajo del saludo; `draft` queda en el orden de `NOTICE_ORDER` pero el Inicio lo pasa siempre en `false`) (lunes, `weekly_summary_{lunes}` al mostrarse).
  - Uno por vez; cada uno como máximo una vez por carga de la app.
  - Pausa de 350 ms entre avisos (`NOTICE_GAP_MS`).
- **Resumen semanal** (`computeWeeklyStats`, semana pasada): días, cantidad por tipo, músculos (5), PRs contra el máximo anterior a la semana y fatiga promedio.
---

## 17. PRs y mejoras

`utils/prUtils.js`.

- **`detectPRs(workout, history)`**: PR de un ejercicio si el peso máximo de la sesión supera el máximo histórico (todas las sesiones de fuerza anteriores) y ese máximo previo es > 0. Devuelve `[{ name, weight }]`.
- **`detectImprovements(workout, history)`**: contra la sesión anterior del ejercicio (la primera según `compareWorkoutsDesc`).
  - Peso máximo mayor → `{ type: 'weight', deltaW }`.
  - Mismo peso con más reps a ese peso → `{ type: 'reps', deltaR, unit }`.
- **Usos**:
  - `WorkoutSummary` usa los dos y saca de las mejoras los ejercicios que ya son PR ("¡Aguantaste N seg más…!" si `secs`).
  - `historyView.findPRWorkouts` aplica la misma regla en una sola pasada.
- **Récords de Progreso**: usan otra fuente, `computeRecords` (sección 18).

---

## 18. Pantalla Progreso

Cálculos puros: `utils/progressStats.js`, `progressView.js`, `progressOverview.js`, `viewPeriod.js`, `delta.js`, `strengthProgress.js`. Orden de la pantalla en `CONTEXTO.md`.

- **`progressStats.js`**:
  - `workoutVolume(w)` = Σ peso×reps de los ejercicios en `reps` con peso > 0.
  - `durationMinutes(w)`: fuerza y cardio por `durationSeconds` (cardio viejo, por `tiempo`); clase por `duracion`; sin dato, `null`.
  - `getWeeklyGoal(profile)` = `diasSemana ?? 3` (`DEFAULT_WEEKLY_GOAL`).
  - `groupExercises`: agrupa por id del catálogo, o por nombre normalizado (las alternativas `alt-…` y los `custom_…` no fragmentan).
  - `computeRecords`: la métrica por ejercicio es kg si alguna vez tuvo peso; si no, segundos si es `secs`; si no, reps. Récord = supera estrictamente al mejor previo; la primera sesión con valor es la base y no cuenta. Devuelve `events`, `total`, `last`, `mostRecords`, `distinctExercises` y `byExercise`.
- **`getFatigueStatus(workouts, today)`** (fuente única de la descarga):
  - Ventana: las 2 últimas semanas completas.
  - `high` si el promedio (1 decimal) es ≥ 7 con ≥ 3 registros.
  - `status`: `'alto'` | `'normal'` | `'sin-datos'`.
- **Períodos** (`resolveViewPeriod`): una clave desconocida pasa a `month`.

  | Clave | Ventana | Se compara contra |
  |---|---|---|
  | `lastWeek` | Última semana completa | La anterior |
  | `15d` | Hoy y 14 días atrás | Los 15 días previos |
  | `month` | Día 1 → hoy (`monthStretch`) | El mismo tramo del mes anterior |
  | `lastMonth` | Mes anterior completo | El mes previo |
  | `13w` / `26w` / `52w` | Semanas hasta la actual | La misma cantidad de días antes |
  | `all` | Desde el lunes del primer workout | Sin comparación |

  `completeWeeksOf`: semanas enteras y cerradas dentro de la ventana.
- **`computeDelta(actual, anterior, { lowerIsBetter, decimals })`**:
  - Colores: verde `#4ade80` mejora, coral `#E57373` empeora, `#9090A8` "= igual".
  - "sin datos previos" si el anterior no tiene datos; "nuevo" si el anterior es 0.
  - `lowerIsBetter` en ritmo y esfuerzo.
  - Diferencias redondeadas a la precisión que se muestra.
- **Tus números**: racha actual y mejor (`computeStreak`), entrenamientos del período y tiempo (Σ `durationMinutes`).
- **Constancia**:
  - `weekDots` y "N/M" contra `diasSemana`.
  - `computeConstanciaBars`: alto = días distintos.
    - Agrupación: en `month`, semanas del mes anterior y el actual (hasta 12; cada semana va al mes de su jueves); en `52w`/`all`, por mes; en el resto, por semana.
    - Color por día según `DAY_TYPE_PRIORITY` (fuerza > clase > tabata > cardio).
    - Línea de objetivo en las vistas semanales.
- **Fuerza** (`computeStrengthProgress`):
  - Excluye las sesiones `deload`.
  - Métrica por ejercicio: `secs` (segundos máximos); `kg` con 1RM de Epley `peso×(1+reps/30)`; `reps` si no tuvo peso.
  - Referencia: la última sesión antes del período; en `all`, la primera.
  - Resultado: mejora, igual, baja o "nuevo".
  - "Récord" si supera todo lo anterior al período (las descargas cuentan como marca previa; en `all`, no hay).
  - Orden: más sesiones → más reciente → nombre. Se muestran 5 (`STRENGTH_TOP`).
  - Titular: "Mejoraste en X de Y ejercicios", "Mantuviste tu nivel en Y ejercicios" o "N ejercicios nuevos…".
  - Volumen por sesión comparado contra el período anterior.
- **Cardio**: carreras válidas (sección 19). Ritmo comparado solo con ≥ 3 carreras de ritmo válido por lado.
- **Bienestar** (`computeBodySummary`):
  - Promedio del esfuerzo (`esfuerzoDe`: `rpe` y, si no hay, `fatigue`) con ≥ 3 registros (`BODY_MIN_RECORDS`).
  - Niveles: < 5 Liviano, 5 a < 7 Moderado, ≥ 7 Alto.
  - Tendencia contra el período anterior.
  - "Podría ser buen momento para una semana más liviana" solo si es Alto, `getFatigueStatus().high` y no hay descarga activa.
  - `FatigueChart`: promedio semanal.
- **Desde el inicio** (`computeSinceStart`):
  - Mejora promedio de fuerza: ejercicios con ≥ 2 sesiones con peso, `(mejor − primero) / primero`.
  - Racha actual contra el promedio de las pasadas.
  - Ritmo: últimas 3 carreras contra las primeras 3 (con ≥ 6).
- **Resumen "Este mes"** (`computeMonthReport`): contra el mismo tramo del mes anterior.
  - Filas: días entrenados; km corridos (carreras válidas); récords de peso (ejercicios cuyo mejor peso del tramo supera su máximo anterior al tramo, si era > 0); esfuerzo promedio (`lowerIsBetter`).
  - Una fila se oculta si es 0 o falta en los dos meses.
  - Línea "Octubre completo: N días · X km" (`fullPrev`).
- **Resumen de cierre** (`computePeriodSummary`, resto de períodos):
  - Constancia en semanas completas: `avgDays`, `met` y `activeWeeks`.
  - % por tipo (`percentagesSummingTo100`).
  - "Mejoraste en N ejercicios" = `computeStrengthProgress(...).improved`, el mismo número que la tarjeta Fuerza.
  - Running con ≥ 2 carreras válidas; en "Todo", el mejor mes.
  - **Titular** (`pickPeriodHeadline`), la primera que se cumpla:
    1. `avgDays ≥ objetivo` → "Sostuviste tu objetivo…".
    2. Mejoró en 3 o más ejercicios.
    3. El ritmo mejoró.
    4. "Mantuviste el hábito: N semanas activas", o "Estás arrancando…" si no hay ninguna.
  - Período vacío → `empty`.
- **Encabezado** (`computeHistorySummary`): total de workouts y meses desde el primero.

---

## 19. Running

`utils/running.js`.

- **Carrera válida** (`isValidRun`): `type: 'cardio'`, `activity` "Running" (sin distinguir mayúsculas), sin `cinta`, `distancia > 0` y duración efectiva > 0. Nunca fechas futuras.
- **Ritmo de un conjunto** (`paceOf`) = tiempo total ÷ km totales.
  - Rango válido: 3:00–12:00 /km (`PACE_MIN_SECONDS`, `PACE_MAX_SECONDS`). Fuera de rango la carrera suma km pero no entra al ritmo.
- **`comparePace`**: necesita ≥ 3 carreras de ritmo válido por lado. `improvement = from − to` (positivo = más rápido). Verde si mejora y gris si no; nunca rojo.
- **`firstLastPace`**: primeras 3 contra últimas 3 (`FIRST_LAST_RUNS`), con ≥ 6.
- **`movingAverage`**: ventana de 3 (`MOVING_AVERAGE_WINDOW`), solo ritmos válidos.
- **`computePaceAxis`**: marcas cada 30 s (60 s si serían más de 6), eje invertido.
- **`computeRunningSummary`**: vacío con menos de 2 carreras. Barras de km por semana, o por mes en Año/Todo (`computeKmBars`).
- **`computeRunningDetail`**:
  - `series` compartida por los gráficos de ritmo y esfuerzo.
  - Total del período y carrera más larga.
  - **Conclusión** (`computeConclusion`, ≥ 6 carreras, `CONCLUSION_MIN_RUNS`): compara el primer y el último tercio.
    - `paceDiff > 5` s = más rápido; `|paceDiff| ≤ 5` = parecido (`PACE_SAME_SECONDS`).
    - `effortDiff < −0,5` = menos esfuerzo; `|effortDiff| ≤ 0,5` = parecido (`EFFORT_SAME`).
    - Frase: rápido + menos esfuerzo → rápido + esfuerzo parecido → mismo ritmo + menos esfuerzo → frase neutral con el dato más positivo.
  - **Récords de todo el historial**: carrera más larga; mejor ritmo (solo carreras ≥ 3 km, `RECORD_MIN_KM`, y ritmo válido); semana con más km. En empate, la más reciente.
- **Navegación**: `/progreso/running` recibe y devuelve `state: { period }`.

---

## 20. Historial

`utils/historyView.js`.

- **`computeSessionList(workouts)`**: workouts reales con fecha, del más reciente al más viejo → `[{ workout, hasPR }]`. No filtra fechas futuras.
- **`groupSessionsByMonth`**: grupos por `YYYY-MM` desc, con `{ key, label: 'Noviembre 2026', count, sessions }`.
- **`findPRWorkouts`**: la regla de `detectPRs` contra sesiones de fecha estrictamente anterior, en una pasada cronológica.
- **`SessionList`**: notas en 2 líneas y nivel de esfuerzo por sesión (`getFatigueLevel`: < 5, 5 a < 7, ≥ 7). Título de fuerza = `nombreSesion(w.exercises)`; el subtítulo sigue siendo `muscleGroups`.
- **`nombreSesion(exercises)`** (`utils/sessionName.js`): nombre de un entrenamiento de fuerza por sus ejercicios principales (Fase 3). Se calcula al mostrar; no se guarda.
  - Principal = fuerza, nivel A o B y multiarticular. En cada bloque (abajo, arriba, core) manda el músculo de los principales; si no hay ninguno, el de más series directas. Los saltos, isométricos, aislamientos y niveles C y D no definen el nombre. Músculo: el original si se reemplazó por otro grupo; si no, el del catálogo. Movilidad no cuenta.
  - Abajo = Glúteos, Isquios, Cuádriceps, Abductores, Aductores, Gemelos · Arriba = Espalda, Pecho, Hombros, Tríceps, Bíceps · Core = Abdominales, Core & Estabilidad.
  - Con abajo y arriba: "[abajo top] y [arriba top]". Solo abajo o solo arriba: los dos primeros de ese grupo (o uno). Core solo si no hay ningún otro músculo (hasta dos).
  - En empate, el que aparece primero en la lista. Sin ejercicios válidos: "Fuerza".
  - Se usa en `SessionCard` (historial y "Últimas sesiones" de Progreso), "Último entrenamiento" y detalle del día (`DiaDetalle`: detalle de los días de la semana y último entrenamiento desplegado) de Inicio, el aviso de entrenamiento en curso, `WorkoutSummary` y el nombre de la rutina del generador (GeneradorTab y FuerzaFlow). No se usa donde "Fuerza" es una categoría (gráficos, porcentajes, colores, filtros, `PeriodResume`, `StrengthCard`).
  - Tests: `utils/sessionName.test.js`.
- **`MonthCalendar`**: color por tipo; el detalle del día se abre en un modal.

---

## 21. Alias de ejercicios

`EXERCISE_ALIASES` y `canonicalExerciseId` en `data/exercises.js`. Funciones puras en `utils/exerciseAliases.js`.

- **Alias**: `glut_11→glut_02`, `glut_12→glut_05`, `hom_07→hom_03`, `bic_05→bic_02`, `isq_07→isq_06`, `hom_04→esp_07`.
- **Se traduce al leer y nunca se escribe**:

  | Dato | Dónde | Función |
  |---|---|---|
  | Historial | `WorkoutsContext` | `normalizeWorkouts` → `normalizeWorkoutExercises` → `normalizeExerciseEntry` (`exerciseId`, `originalExerciseId` y `name`; no toca `muscle` ni las series) |
  | Favoritos / never | `db.js` | `normalizeIdList` |
  | Rutinas propias | `db.js` | `normalizeRoutine` |
  | En curso | `db.js` y `WorkoutDraftContext` | `normalizeInProgress` |
  | `pendingGeneratedIds` | FuerzaFlow | `normalizeIdList` |

- **Para sumar un alias**:
  1. Borrar el duplicado del catálogo.
  2. Agregar `viejo: 'canónico'` a `EXERCISE_ALIASES`. El canónico tiene que existir y no puede ser alias de otro (hay test).
  3. Actualizar `routines.js` y los `alt` que lo nombren.
  4. Al renombrar un ejercicio, agregar el nombre viejo a `EXERCISE_NOMBRES_ANTERIORES` (sección 35): hay búsquedas por nombre.
- **Rutinas pre-armadas**: los `muscles` de `routines.js` no se actualizaron tras pasar ejercicios a Abductores. La sugerencia diaria que los comparaba exacto se eliminó el 17/12.

---

## 22. Formato de números

`utils/format.js`: `Intl.NumberFormat('es-AR')` con espacio no separable (U+00A0) antes de la unidad. Los valores nulos devuelven "—".

| Función | Formato |
|---|---|
| `formatKg` | Hasta 2 decimales: "22,25 kg" |
| `formatDeltaKg` | Con signo `+`/`−`; `null` si redondea a 0 |
| `formatPct` | Entero con signo |
| `formatPercent` | Entero sin signo |
| `formatScore` | 1 decimal fijo |
| `formatNumber` | Hasta 1 decimal |
| `formatKm` | Hasta 1 decimal: "58,1 km" |
| `diffKg(a, b)` | Resta redondeada a 2 decimales (número) |

---

## 23. Pendiente / no implementado

- **Reglas de frecuencia por músculo u objetivo** (volumen semanal objetivo, fatiga acumulada, tiempo desde el último récord): no implementadas.
- **Uso de `fechaNacimiento`, `pesoKg` y `alturaCm`** en cualquier cálculo: se piden y se guardan, pero todavía nadie los lee fuera de "Mis datos".
- **Series y reps por objetivo**: no existen (`OBJETIVO_PARAMS` se borró el 17/12).
- **UI para favoritos**: no existe.
- **`settings.restTimerSeconds` como descanso por defecto**: se edita pero no se usa.
- **Esfuerzo por ejercicio** en fuerza: solo hay un esfuerzo (`rpe`) por sesión.
- **Uso de `runType` y `rpe`**: se guardan y se muestran, pero ningún cálculo los lee todavía .
- **Ejercicios propios en el generador**: no tienen `pattern`.
- **Editar un workout ya guardado**: no existe; solo se retoma el borrador en curso.
- **Técnica de carrera** (drills de running) en la biblioteca.
- **Plan semanal**: no existe (se eliminó el 18/12/2026). Nada ubica sesiones en días concretos.
- **Racha con 1 o 2 días por semana**: la racha pide siempre 3 días, aunque en Configuración se elijan menos.
- **Pliometría, movilidad y corredores**: ninguna rutina automática los usa.

---

## 24. Deuda técnica detectada

Solo el listado; nada de esto se corrigió. Las líneas corresponden al commit de la primera línea.

**Inconsistencias entre pantallas**
- `nivel`: ya nada lo escribe ; el cuestionario anterior y el onboarding viejo escribían `principiante|intermedio|avanzado`, pero los perfiles que lo eligieron en el "Mi perfil" que ya no existe tienen `'Principiante (<1 año)'|'Intermedio (1-3 años)'|'Avanzado (>3 años)'`, con otros rangos de tiempo. `isBeginner` acepta los dos (`src/utils/returnRoutine.js:39`); ya no se unifican.
- `'Gym completo'` está fijo como valor inicial en `GeneradorTab.jsx:23` y `FuerzaFlow.jsx:451`. En pantalla se muestra como "Máquinas" (`EQUIP_OPTIONS`).
- Configuración describe la descarga como "Fuerza: 65% del peso habitual, 2 series" (`ConfigPage.jsx:270`), pero ya no se reducen series; solo hay una línea de referencia de peso.
- "Entrenado recientemente": 72 h en `GeneradorTab.jsx:32` y 48 h en `FuerzaFlow.jsx:491`.
- Umbrales de cansancio distintos: ≤ 4 / 5–7 / ≥ 8 en `src/components/registro/FatigueInput.jsx:6`, `src/components/registro/WorkoutSummary.jsx:204` y `src/components/historial/MonthCalendar.jsx:168`; < 5 / 5–<7 / ≥ 7 en `src/utils/progressView.js:25-26`.

**Campos de Firestore que se escriben y no se leen**
- `profile.fechaNacimiento`, `profile.pesoKg` y `profile.alturaCm`: solo los muestra "Mis datos".
- `profile.tipoRutina` (campo viejo del perfil): ya no se escribe; lo lee solo `getTrainedMusclesRecovery` (`src/hooks/useWorkouts.js:69`), que nadie llama.
- `settings.restTimerSeconds`: se edita en `ConfigPage.jsx:282`, pero el timer usa `descansoPorDefecto` (sección 28).
- `settings.coverUrl`: solo valor por defecto (`src/services/db.js:28`, `src/utils/profileLoad.js:9`).
- `workout.muscleGroups` en cardio y clase: siempre `[]`.
- **Legacy**:
  - `profile.objectives`, `profile.tiposPreferidos`, `profile.sesionesFuerzaObjetivo` y `profile.equipamiento`: quedan en perfiles viejos; la app ya no los lee ni los escribe.
  - `profile.pausa`, colecciones `intentions`, `tabataRecords` y `tabataSettings`, y documentos `type: 'pausa'|'descanso'`.
  - `profile.semanasJustificadas`: solo lectura, ya no se escribe.
  - `data/achievements` y `settings.deloadsCompleted`: quedaron sin uso al eliminar los logros.
  - `DescansIcon` (`src/components/icons/WorkoutIcons.jsx:59`) existe solo por el tipo legacy `descanso`.

**Funciones exportadas sin uso (fuera de tests)**
- `getWorkouts`, `getFavorites`, `toggleFavorite`: `src/services/db.js`.
- `getLastFatigueForExercise`, `getTrainedMusclesRecovery`, `getWeekWorkouts`: `src/hooks/useWorkouts.js:60,68,82`. Las devuelve el hook y nadie las usa.
- `weekKey`, `isToday`: `src/utils/dates.js:33,36`. `weekStart` (`:30`) solo la usa `weekKey`.
- Solo usados en tests: `pctChange`, `computeMayorProgreso`, `computeMasTrabajado`, `computeTotals` (`src/utils/progressStats.js:37,184,210,228`).

**Código muerto o riesgoso**
- Assets sin referencia: `src/assets/valencia-portada.jpg`, `public/logo-full.png.png`, `public/logo-icon.png.png` (doble extensión).
- `getTrainedMusclesRecovery` mide horas (48/72) comparando solo días (`useWorkouts.js:72-75`).
- Ejercicios propios sin `pattern`, `unilateral` ni `unit` (`FuerzaFlow.jsx:512`): el generador los ignora y `suggestNextExercise` se salta las reglas si el último ejercicio es propio.
- "hace 1 días" y desfase de un día antes del mediodía (`Inicio.jsx:104`, `differenceInDays` sobre las 12:00).
- UTC en lugar de hora local en el nombre del archivo exportado (`ConfigPage.jsx:125`).
- `updateProfile` sin `catch` ni rollback (`src/context/AuthContext.jsx:94-99`). `saveInactividad` no espera ni captura (`Inicio.jsx:787`).
- Fechas futuras: el wizard permite cualquier fecha y `computeInactivityInfo` toma la máxima sin descartar futuras (`Inicio.jsx:218-227`).

**Biblioteca de ejercicios (`src/data/exercises.js`)**
- Ids, prefijos y los pares abd_04/glut_08 y abd_02/glut_patada_lateral **no son deuda**: son decisiones de producto (ver `CONTEXTO.md` → Biblioteca de ejercicios).
- `cargaLumbar` (campo opcional, se lee como false si falta): `cua_01`, `isq_01`, `glut_03`, `esp_02`, `cor_05` y `cor_06`; lo usa el filtro de espalda (sección 14). `cargaEspaldaBaja` (opcional): las 5 bisagras y `esp_02` Remo con barra; lo usan `hardRulesOk` y los pares (sección 28).
- Comparten músculo, patrón y equipo, sin una decisión tomada: `glut_01`/`glut_02`, `cua_02`/`cua_09`, `cua_04`/`cua_05`, `bic_02`/`bic_03`.
- Los `muscles` de las rutinas pre-armadas (`src/data/routines.js`) no reflejan que esos ejercicios pasaron a Abductores (se dejó así a propósito por la sugerencia diaria).

---

## 25. Datos del plan semanal eliminado

El plan semanal (cuestionario, Mi semana, motor de focos) se eliminó el 18/12/2026. `users/{uid}/data/plan` queda en Firestore como estaba. `utils/planGuardado.js` (puro) y `hooks/usePlanGuardado.js` (lectura con caché local `plan_cache_{uid}`) leen dos cosas:

- **`minimosRacha(plan, actual)`** → `{ [lunes]: planificadas }` de cada semana guardada en `semanas`, más la del inicio si no quedó guardada (según `respuestas.semana`). No cuentan Descanso, Extra, los días anteriores al inicio (`inicio`, o la fecha más vieja del documento) ni los no disponibles; un `descansoSugerido` sin aplicar cuenta recién en una semana cerrada. Sin respuestas, `{}`. Da lo mismo que el cálculo del plan.
- **`evitabaEspalda(plan)`**: `respuestas.evitar.espalda`; en las respuestas de la primera versión, si la lesión escrita menciona la espalda. Vale hasta que se toque "Evitar peso en la espalda baja" en Configuración.

Además, los entrenamientos hechos desde el plan guardan `planDia.nombre`, que sigue siendo su título (`tituloFuerza`, sección 20). Un borrador viejo con `planSesion` se abre como una sesión común. Las rutas `/plan…` llevan al Inicio.

Tests: `planGuardado.test.js`.

---

## 28. Pares y descanso en el registro

`utils/superseries.js` (funciones puras) y `components/registro/FuerzaFlow.jsx`. En pantalla no se usa la palabra "superserie".

- **`cargaEspaldaBaja`** (`data/exercises.js`, opcional, por defecto false): carga sostenida sobre la espalda baja. Lo llevan todos los de patrón `bisagra` (`glut_03` Kettlebell swing, `isq_01` Peso muerto convencional, `isq_02` Peso muerto B-stance, `hiperextensiones` Hiperextensiones, `landmine-rdl` Landmine RDL) y los remos inclinados sin apoyo del pecho ni del brazo (`esp_02` Remo con barra). No lo llevan `esp_04` Remo polea baja, `esp_05` Remo con Mancuerna (una mano apoyada en el banco), `esp_06` Remo en prono (pecho apoyado) ni los jalones.
- **Pares** (`armarGrupos(entradas)`): con los ejercicios en el orden cargado, se prueban las posiciones 1+2, 3+4, 5+6… Cada par es `{ tipo: 'par', numero, indices: [i, i + 1] }` si sus dos ejercicios son compatibles (`parCompatible`); si no, los dos quedan sueltos (`{ tipo: 'suelto', indices: [i] }`) y se sigue con el par siguiente (no se corre la ventana). Con cantidad impar, el último va suelto.
  - Compatibles: uno de tren inferior y otro de superior (`PATTERN_REGION`), o uno de empuje y otro de tracción (`PATTERN_ZONE`); sin el mismo patrón y sin dos con `cargaEspaldaBaja`.
  - Nunca forman par (`puedeFormarPar`): core (región core), pliometría (patrón `salto`), movilidad y los ejercicios sin patrón (propios, alternativas fuera del catálogo).
  - Vale para cualquier rutina cargada (generador, pre-armadas, rutinas guardadas, modo libre). Se calcula en cada render con la lista actual, así que agregar, quitar, cambiar o reordenar ejercicios lo recalcula.
  - Pantalla: los dos ejercicios del par van en un recuadro (`data-par`) con el título "Par N · Hacé una serie de cada uno y después descansá" (`TEXTO_PAR`).
- **Descanso** (`descansoPorDefecto(index, grupos, entradas)`, reemplaza a `getRestTimer(objetivo)`; `OBJETIVO_PARAMS` y `getRestTimer` se borraron porque nada más los usaba):
  - Suelto: 120 s (`DESCANSO_PESADO`) si es nivel A o B; 75 s (`DESCANSO_LIVIANO`) si es C o D.
  - Par: el primer ejercicio no tiene timer (devuelve null; la tarjeta muestra "Pasá al siguiente" en lugar de ⏱); el segundo lleva 120 s si alguno de los dos es A o B y 75 s si no.
  - Nivel: el del catálogo; fuera del catálogo, el de la entrada o, si no tiene, cuenta como C.
  - Si la persona eligió un descanso a mano con ✏️ (`exData.restSecs`), se respeta, también en el primero de un par.
- **Tests**: `utils/superseries.test.js` (compatibilidad, armado de pares, recálculo, descanso), `utils/routineRules.test.js` (`cargaEspaldaBaja` en la biblioteca, filtro de espalda, regla dura y desempate por equipamiento) y `components/registro/FuerzaFlow.test.js` (pares en pantalla, "Pasá al siguiente", 2:00 / 1:15 y descanso a mano).

---

## 35. Biblioteca: modelo de clasificación

Los metadatos anatómicos y biomecánicos de los 110 ejercicios. Los usan el filtro de espalda y el nombre de las sesiones. La progresión, la duración y las alternativas en pantalla siguen leyendo solo `data/exercises.js`.

- **`data/exerciseMetadata.js`**: `MUSCULOS` (músculos del modelo y la categoría de `MUSCLE_GROUPS` que les corresponde; `[]` si la app no tiene una, como el tibial anterior) y `EXERCISE_METADATA` por id. Guarda solo lo que el catálogo no dice; no repite nombre, `muscle`, nivel, unidad ni marcas de espalda.
- **`data/exerciseSources.js`**: las fuentes, qué se leyó de cada una (`texto`, `resumen` o `extracto`) y qué respaldan.
- **`utils/exerciseModel.js`**: los vocabularios y `clasificarEjercicio(entrada)`, la única lectura. Devuelve `{ id, estado, origen, muscle, tipo, faltantes, listas, datos }` sin modificar la entrada. También `sePuedeHacerCon(entrada, elementos)` (`null` si no se conoce el equipo) y `mismaFamilia(entrada)`.

**Reglas del modelo**

- `patron` es anatómico; el `pattern` del catálogo es el agrupamiento del motor. Ejemplo: `curl_femoral` es flexión de rodilla en el primero y va con la cadera en el segundo.
- Principales, secundarios y estabilizadores son papeles, no porcentajes. La movilidad no tiene: dice qué estira.
- `columna` separa `cargaExterna`, `demandaLumbar` y `tronco`. `cargaLumbar` (filtro de espalda) = `cargaExterna` alta. Ningún valor significa "seguro para una lesión".
- `equipo` es una lista de alternativas; cada una tiene los elementos que hacen falta a la vez.
- `ejecucion: 'variable'` + `opciones`: el ejercicio admite más de una forma (8 casos). Si cambia la posición, `apoyo` es `'variable'`. Estabilidad y columna son las de la forma más exigente, y la nota lo dice.
- `decision`: pregunta abierta sobre la clasificación. `aplazado`: cambio del catálogo ya acordado para después; no afecta el estado.

**Atributos para las fases siguientes (Fase 2b).** Son datos listos; hoy no cambian ningún cálculo, salvo los músculos por grupo.

| Atributo | Qué es | Lo va a usar |
|---|---|---|
| `region` | `inferior`, `superior`, `core`, `cuerpo_completo` o `movilidad`. Coincide con el tren inferior o superior de su músculo. `cor_05` es `cuerpo_completo`; el generador lo trata como core | Sin uso todavía |
| `porLado` | `true` si cada serie se hace una vez por lado. Unilaterales, asimétricos y variables, siempre; alternados y movilidad, según `unilateral` del catálogo. La duración de la sesión se sigue calculando como antes | Fase 5 |
| `progresion` | `{ vias, carga, base }`. `vias` va en orden de preferencia; en los de segundos la primera es `tiempo` y no hay `repeticiones`. `carga` es qué se incrementa. `base` es siempre `'heuristica'`. No es la escalera de `utils/progression.js` | Fase 7 |
| `alternativasIds` | Hasta 3 ids, del más cercano al menos. Mismo tipo, un principal en común y patrón compatible. `[]` si el catálogo no tiene uno. No reemplaza al `alt` del catálogo | Fase 5 y registro |

- `alternativasDe(entrada)` devuelve `[{ id, cambiaEquipo, equipo, estabilidad }]`. `equipo`: `igual`, `sin_equipo`, `sin_maquina`, `sin_barra` u `otro`. `estabilidad`: `mas`, `menos` o `igual` (`null` en movilidad). Se calculan de los metadatos; no se guardan.
- `problemasAlternativa(id, altId)` dice por qué una no sirve: `mismo`, `tipo`, `musculo` o `patron`. `patronesCompatibles` tiene los grupos de patrones, que son heurísticos. Para comparar músculos, la porción clavicular cuenta como pectoral mayor y el aductor mayor como aductores.
- Sin alternativa coherente: `gem_01`, `gem_06`, `cor_03`, `cor_05`, `mov_07`, `mov_10` y `mov_11`. Un test comprueba que ningún ejercicio del catálogo cumple las condiciones; si se agrega uno que sí, el test falla y hay que completarlo.
- Los `alt` del catálogo que no existen o no son coherentes están en el inventario, "Alternativas propuestas".

**Qué es heurística (criterio del motor, no un dato medido)**

- `tecnica`, `estabilidad`, `exigencia`, `progresion` y las alternativas, siempre. `columna`, salvo con `base: 'evidencia'`.
- `confianza: 'heuristica'`: toda la clasificación se aceptó sin fuente directa (`cor_04`, `mov_01`). Las otras confianzas son `alto` (al menos una fuente del mismo ejercicio), `medio` (variantes cercanas, o solo un extracto de ACE) y `pendiente` (hoy ninguno).
- La intensidad prescrita no se guarda: depende de series, reps, peso y esfuerzo.

**Estados**

- `completo`.
- `parcial`: lado, apoyo, validación o una lista sin definir; una `decision` abierta; o un ejercicio del que solo se conoce el músculo. Hoy no hay ninguno en el catálogo.
- `desconocido`: ni el músculo.
- Un id viejo usa los datos del actual (`EXERCISE_ALIASES`). Una alternativa `alt-…` se reconoce solo por nombre exacto, actual o anterior. Un ejercicio propio nunca se asocia por el nombre ni recibe músculos inventados.

**Listas vacías:** `[]` = se revisó y no hay ninguno relevante; `'sin_definir'` en lugar de la lista = no se sabe (hoy no hay ninguna). `clasificarEjercicio(...).listas` lo devuelve por papel: `'definido'`, `'ninguno'` o `'desconocido'` (`null` en movilidad). Una lista desconocida deja el ejercicio en `parcial`.

**Vocabularios oficiales** (`utils/exerciseModel.js`): `PATRONES_ANATOMICOS`, `ACCIONES`, `APOYOS`, `LADOS`, `FAMILIAS`, `ELEMENTOS_EQUIPO`, `CONFIANZAS`, `REGIONES`, `VIAS_PROGRESION` (carga, repeticiones, tiempo, rango, tempo, unilateral, palanca, inestabilidad, altura) y `CARGAS` (barra, mancuerna, kettlebell, maquina_polea, banda, tobillera, peso_corporal, sin_carga); los músculos, en `MUSCULOS`. Un valor nuevo se agrega primero ahí: los tests fallan ante uno fuera de lista.

**Nombres anteriores** (`EXERCISE_NOMBRES_ANTERIORES`, `data/exercises.js`). Diez ejercicios cambiaron de nombre con el mismo id:

| ID | Nombre anterior | Nombre actual |
|---|---|---|
| `isq_01` | Peso Muerto | Peso muerto convencional |
| `isq_03` | Sentadilla punta pies elevados | Sentadilla con puntas sobre disco |
| `cua_06` | Sentadilla talones elevados | Sentadilla con talones sobre disco |
| `glut_reverse_frog` | Reverse Frog | Reverse frog en banco |
| `glut_abd_pausa` | Abducción con pausa | Plancha lateral en banco con abducción |
| `tri_04` | Tríceps banda elástica | Extensión de tríceps con banda hacia abajo |
| `abs_02` | Plancha con flexión | Plancha arriba-abajo |
| `abd_02` | Abducción piernas tobilleras | Apertura y cierre de piernas con tobilleras |
| `glut_patada_lateral` | Patada lateral con tobillera | Patada lateral con tobillera (de pie o de costado) |
| `abi_04` | Scissors Abs | Tijeras (frontal o cruzada) |

- El catálogo sigue guardando el nombre viejo en el `alt` de `cua_09`, `tri_06`, `abs_01` y `abs_05`. Se resuelve con `indicePorNombre` y se muestra con `nombreActual`.
- `indicePorNombre` (un nombre actual gana sobre uno anterior) lo usan `getExerciseUnit`, `resolveExerciseTipo`, `groupExercises`, el cambio a la alternativa en `FuerzaFlow` y `clasificarEjercicio`.
- `coincideNombre` hace que los buscadores encuentren por los dos nombres: Biblioteca, armado de rutinas, reemplazo de un ejercicio, progresión por ejercicio y "Ejercicios que no hacés".
- `normalizeExerciseEntry` y `normalizeRoutine` muestran el nombre actual al leer el historial, el entrenamiento en curso y las rutinas. Firestore no se reescribe. Un ejercicio propio con un nombre viejo no se toca.

**Informes:** `docs/biblioteca/INVENTARIO.md` y `docs/biblioteca/REFERENCIAS.md`. Se rehacen con `node scripts/generar-biblioteca.mjs` después de editar los metadatos; no se editan a mano.

**Test de regresión** (`data/exerciseMetadata.test.js`): compara con `data/__fixtures__/fase1.json` el catálogo campo por campo y la progresión de cada ejercicio.

**Quedó pendiente**

- Por decidir: reemplazar los `alt` incoherentes o inexistentes por las alternativas propuestas (cambia pantallas), incluido el texto secundario y el `alt` de `abd_02`.
- Redundancia por `familia`, que el motor todavía no mira.
- `abi_02` no tiene carga externa alta: no entró en el filtro.


**Paso aparte** (cambia las rutinas): pasar `gem_01` a pliometría y crear "Tijera cruzada" como ejercicio nuevo.
