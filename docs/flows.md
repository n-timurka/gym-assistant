# Gym Assistant — Main User Flows

This document maps the core end-to-end user flows in **Gym Assistant**, linking views, composables, services, and Firestore collections.

---

## 1. Authentication & Route Guard Flow

```mermaid
sequenceDiagram
    participant User
    participant Router as Vue Router (src/router/index.ts)
    participant Auth as useAuth (Firebase Auth)
    participant Page as Login / Signup / TabsPage

    User->>Router: Navigate to route (e.g. /tabs/workouts)
    Router->>Auth: Wait until authInitialized === true
    Auth-->>Router: onAuthStateChanged resolves (currentUser)
    alt Route has meta.requiresAuth && !isAuthenticated
        Router-->>Page: Redirect to /login
    else Route has meta.requiresGuest && isAuthenticated
        Router-->>Page: Redirect to /tabs/workouts
    else Authorized
        Router-->>Page: Render requested view
    end
```

1. On app boot, [src/composables/useAuth.ts](../src/composables/useAuth.ts) registers `onAuthStateChanged` once.
2. Protected routes (`/tabs/*`, `/workouts/:id`, `/exercises/:id`, `/programs/:id`) set `meta: { requiresAuth: true }`.
3. Guest routes (`/login`, `/signup`) set `meta: { requiresGuest: true }`.
4. Signing up (`SignupPage.vue`) or signing in (`LoginPage.vue`) updates `currentUser` and navigates to `/tabs/workouts`.

---

## 2. Weekly Workout Planning Flow

1. User opens **Workouts** (`/tabs/workouts`, `WorkoutsPage.vue`).
2. `WeekNavigation.vue` and `WeekDayNavigation.vue` allow switching weeks and selecting a specific day.
3. Workouts for the current user are queried from the `workouts` collection and filtered by week/day.
4. User can tap **+** to open `AddWorkoutModal.vue` and create a new `Planned` workout for the selected date (either blank or from a program/template).
5. Tapping a workout card navigates to `/workouts/:id` (`WorkoutDetailPage.vue`).

---

## 3. Workout Lifecycle (`Planned` → `Ongoing` → `Completed`)

Managed by [src/composables/useWorkoutDetail.ts](../src/composables/useWorkoutDetail.ts) via `provide`/`inject`:

```mermaid
stateDiagram-v2
    [*] --> Planned: Create workout (AddWorkoutModal)
    Planned --> Ongoing: Start Training (sets startTime = ISO now)
    Ongoing --> Completed: Confirm End Training (sets endTime, saves progress)
    Completed --> [*]
```

### 3.1 Planned Mode (`WorkoutPlannedView.vue`)
- View planned exercises with hydrated metadata from the `exercises` collection.
- Add or swap exercises via `useExercisePicker` + `AddExerciseModal.vue` (duplicate exercises are prevented; latest recorded weight is pre-filled via `useProgressRecords.getLatestWeight`).
- Reorder exercises, delete individual exercises (`confirmDeleteExercise`), or clear the whole workout (`confirmClearWorkout`).
- Changes are debounced (`1000ms`) and persisted to `workouts/{id}`.
- Tapping **Start Training** transitions `status` to `Ongoing` and sets `startTime`.

### 3.2 Ongoing Mode (`WorkoutOngoingView.vue`)
- Exercises are presented in a swipeable **Swiper** deck (`WorkoutExerciseCard.vue`).
- Users edit `weight` (or minutes for Cardio) and `reps`, and toggle `isCompleted` on each set.
- Completion progress bar updates live via `calculateWorkoutProgress`.
- Users can trigger the rest timer (`pickRestTime` → `useRestTimer.startTimer`).
  - Timer state (`endTime`, `duration`) is persisted in `localStorage` so it survives refreshes and backgrounding.
  - Floating `RestTimerModal.vue` stays visible across tabs (rendered in `App.vue`).
  - When finished, `useSound` plays `/sounds/alarm.mp3` and `useNotifications` sends a local notification (`@capacitor/local-notifications` on native or Service Worker / Web Notification on web).
- Tapping **End Training** opens `confirmEndTraining(hasCompletedSets)`. On confirmation:
  - `status` becomes `Completed` and `endTime` is recorded.
  - `useProgressRecords.saveWorkoutProgress` writes a document to `progress` for each exercise (most common weight for strength; max duration for Cardio only when beating the previous best).

### 3.3 Completed Mode (`WorkoutCompletedView.vue`)
- Displays completion summary: date, total duration (`calculateDuration`), total completed sets, and exercise-by-exercise breakdown (`WorkoutCompletedItem.vue`).

---

## 4. Exercises Browsing, Filtering, Similar & Progress

1. User opens **Exercises** (`/tabs/exercises`, `ExercisesPage.vue`).
2. Exercises are loaded from the shared real-time store ([src/stores/exerciseStore.ts](../src/stores/exerciseStore.ts)).
3. User filters by **Category** (`Chest`, `Back`, `Shoulders`, `Biceps`, `Triceps`, `Legs`, `Abs`, `Cardio`), **Type** (`Free weights`, `Machines`, `Cable Machine`, `No Equipment`), or search query.
4. Selecting an exercise navigates to `/exercises/:id` (`ExerciseDetailPage.vue`), showing:
   - Image (cached via Workbox / Capacitor Filesystem), description, primary & secondary muscles, step-by-step instructions (`howTo`), and form tips.
   - `SimilarExercisesList.vue` displaying alternative exercises referenced by `similar`.
   - User's historical best/progress records queried from `progress`.

---

## 5. Programs & Workout Templates Flow

1. User opens **Programs** (`/tabs/programs`, `ProgramsPage.vue`).
2. [src/services/programService.ts](../src/services/programService.ts) subscribes to the user's `programs` collection ordered by `createdAt` desc.
3. User creates a new program or opens an existing one (`/programs/:id`, `ProgramDetailPage.vue`).
4. Inside `ProgramDetailPage.vue`:
   - Edit program metadata (`name`, `description`, `workoutsPerWeek`, `difficultyLevel`, `isActive`) via `ProgramSettingsModal.vue`.
   - Add, edit, or remove `ProgramWorkout` entries (`ProgramWorkout.vue`) and their `ProgramWorkoutExercise` targets (`sets`, `reps`).
   - Persist updates via `programService.updateProgram`, or remove via `programService.deleteProgram`.

---

## 6. Account Management Flow

1. User opens **Account** (`/tabs/account`, `AccountPage.vue`).
2. Loads and saves `PersonalData` in `users/{uid}` (name, birth date, height, weight, calculated BMI, body composition, and `weightHistory` entries).
3. Displays current authenticated email and provides **Sign Out**, which calls `useAuth().logout()` and redirects to `/login`.
