# Gym Assistant — Architecture Documentation

This document describes the architectural principles, module inventory, component structure, state flow, and system design of **Gym Assistant**.

---

## 1. System Overview

**Gym Assistant** is a cross-platform fitness companion application built for Web, PWA, and Mobile (iOS/Android via Capacitor). It enables users to browse an exercise library, structure workout programs, plan weekly schedules, log ongoing workouts with rest timers, and track personal lifting progression.

```mermaid
graph TB
    subgraph Client ["Client Application (Ionic + Vue 3)"]
        direction TB
        subgraph Presentation ["Presentation Layer"]
            Pages["Views (Workouts, Exercises, Programs, Account, Auth)"]
            UIComponents["UI Components & Modals"]
        end

        subgraph DomainState ["Domain & State Layer"]
            ExerciseStore["Exercise Store (useExerciseStore)"]
            Services["Domain Services (programService, workoutDialogs)"]
            Composables["Composables (useAuth, useWorkoutDetail, useExercisePicker, useProgressRecords, useRestTimer, useNotifications, useSound)"]
            Helpers["Helpers (date, workout, capacitor, image-cache)"]
        end

        subgraph DataAccess ["Data Access Layer"]
            FirebaseComposable["useFirebase Generic CRUD"]
            FirebaseConfig["firebase.config.ts"]
        end

        subgraph DevicePlatform ["Device & Platform Bridge"]
            CapacitorBridge["Capacitor Plugins (Filesystem, Haptics, LocalNotifications)"]
            ServiceWorker["PWA Service Worker / Workbox Runtime Caching"]
        end
    end

    subgraph FirebaseCloud ["Firebase Cloud Backend"]
        FirebaseAuth["Firebase Authentication"]
        CloudFirestore["Cloud Firestore (users, exercises, workouts, programs, progress, week_plans)"]
        CloudStorage["Firebase Cloud Storage (Exercise Media)"]
    end

    Pages --> UIComponents
    Pages --> ExerciseStore
    Pages --> Services
    Pages --> Composables
    Composables --> Services
    Composables --> Helpers
    ExerciseStore --> FirebaseComposable
    Services --> FirebaseComposable
    Composables --> FirebaseComposable
    Composables --> CapacitorBridge
    Composables --> ServiceWorker
    FirebaseComposable --> FirebaseConfig
    FirebaseConfig --> FirebaseAuth
    FirebaseConfig --> CloudFirestore
    FirebaseConfig --> CloudStorage
```

---

## 2. Technology Stack

Exact dependency versions from [package.json](../package.json):

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **UI Framework** | [Vue 3](https://vuejs.org/) | `^3.5.44` | Composition API, `<script setup lang="ts">`, SFCs |
| **Routing** | [Vue Router](https://router.vuejs.org/) | `^4.5.0` | Client-side routing via `@ionic/vue-router` |
| **Mobile & Design System** | [Ionic Framework Vue](https://ionicframework.com/) | `^9.0.10` | `@ionic/vue`, `@ionic/vue-router`, `ionicons ^8.1.0` |
| **Native Runtime** | [Capacitor](https://capacitorjs.com/) | `^8.6.0` | `@capacitor/core`, `@capacitor/cli ^8.4.1`, `filesystem ^8.1.5`, `haptics ^8.0.2`, `local-notifications ^8.3.1` |
| **Language** | [TypeScript](https://www.typescriptlang.org/) | `~5.9.0` | Static typing with `vue-tsc ^2.2.12` |
| **Bundler & PWA** | [Vite](https://vitejs.dev/) | `^8.3.5` | `@vitejs/plugin-vue ^6.0.10`, `@vitejs/plugin-legacy ^8.2.3`, `vite-plugin-pwa ^2.0.0` |
| **Backend & Auth** | [Firebase](https://firebase.google.com/) | `^13.1.0` | Auth, Cloud Firestore, Cloud Storage, Hosting; `firebase-tools ^15.37.0` |
| **Carousels & Swiping** | [Swiper](https://swiperjs.com/) | `^14.3.0` | Ongoing workout swipeable exercise deck |
| **Unit Testing** | [Vitest](https://vitest.dev/) | `^5.0.5` | `@vue/test-utils ^2.4.11`, `jsdom ^22.1.0`, `@vitest/coverage-v8 ^5.0.5` |
| **E2E & Component Testing** | [Cypress](https://www.cypress.io/) | `^16.3.0` | `cypress-firebase ^4.6.0`, `@firebase/rules-unit-testing ^6.0.0`, `start-server-and-test ^3.0.13` |
| **Linting** | [ESLint](https://eslint.org/) | `^10.15.0` | `eslint-plugin-vue`, `@vue/eslint-config-typescript`, `eslint-plugin-cypress`, `eslint-plugin-prettier` |

---

## 3. Directory Layout

```text
gym-assistant/
├── .github/                 # Project workflow docs and automation config
├── cypress/
│   ├── components/          # Cypress component test specs (*.cy.ts)
│   ├── e2e/                 # Cypress E2E test specs (*.cy.ts)
│   └── support/             # Commands, component mocks, emulator tasks
├── data/                    # Seed scripts and datasets
│   ├── exercises.ts         # Exercise catalog seed records
│   ├── programs.ts          # Starter program seed records
│   ├── seed.ts              # Firestore seeding CLI script
│   └── users.ts             # Demo user seed records
├── docs/
│   ├── planning/
│   │   └── github-issues.md # Index of authoritative GitHub Issues
│   ├── architecture.md      # This file
│   ├── coding-style.md      # Code standards, formatting, conventions
│   ├── data-schema.md       # Firestore collections, types, indexes, rules
│   ├── flows.md             # End-to-end user flows and diagrams
│   ├── tasks.md             # Legacy prioritized backlog notes
│   └── testing.md           # Unit, component, and E2E testing guide
├── public/                  # Static assets, alarm.mp3, PWA icons/manifests
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── program/         # Program-specific components (ProgramWorkout.vue)
│   │   └── workout/         # Workout views, cards, and modals
│   ├── composables/         # Stateful business logic & Firebase/device hooks
│   ├── data/                # In-app static template definitions (templates.ts)
│   ├── helpers/             # Stateless utilities and device adapters
│   ├── router/              # Ionic Vue Router routes and auth guard
│   ├── services/            # Domain services and dialog controllers
│   ├── stores/              # Module-scoped shared reactive stores
│   ├── theme/               # Global Ionic CSS variables and palettes
│   ├── types/               # TypeScript interfaces, enums, Firestore types
│   ├── views/               # Page-level tab and detail views
│   ├── App.vue              # Root shell, auth loading barrier, floating RestTimerModal
│   ├── firebase.config.ts   # Firebase client SDK initialization & emulator hooks
│   └── main.ts              # App bootstrap and Ionic registration
├── tests/
│   ├── fixtures/            # Centralized Vitest fixtures (mockAuth, ionicStubs, seedData)
│   └── unit/                # Vitest unit specs (components, composables, helpers, services, stores, views)
├── capacitor.config.ts      # Capacitor config (appId: com.gymass.app, webDir: dist)
├── cypress.config.ts        # Cypress E2E + Component config with emulator settings
├── eslint.config.ts         # ESLint flat config
├── firebase.json            # Hosting, rules, and local emulator ports
├── firestore.rules          # Cloud Firestore security rules
├── storage.rules            # Cloud Storage security rules
├── package.json             # Dependencies and npm scripts
└── vite.config.ts           # Vite, VitePWA/Workbox, and Vitest config
```

---

## 4. Module Inventory

### 4.1 Views (`src/views/`)

| View | Route | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `LoginPage.vue` | `/login` | Guest only | Email/password sign-in |
| `SignupPage.vue` | `/signup` | Guest only | Account registration |
| `TabsPage.vue` | `/tabs/` | Authenticated | Bottom tab bar container |
| `WorkoutsPage.vue` | `/tabs/workouts` | Authenticated | Weekly calendar, day selector, workout list, create workout |
| `ExercisesPage.vue` | `/tabs/exercises` | Authenticated | Browsable exercise catalog with category/type filters and search |
| `ProgramsPage.vue` | `/tabs/programs` | Authenticated | User workout programs list and creation |
| `AccountPage.vue` | `/tabs/account` | Authenticated | Personal data, body metrics/BMI, weight history, sign-out |
| `WorkoutDetailPage.vue` | `/workouts/:id` | Authenticated | Planned / Ongoing / Completed workout lifecycle |
| `ExerciseDetailPage.vue` | `/exercises/:id` | Authenticated | Exercise instructions, muscles, tips, similar exercises, progress |
| `ProgramDetailPage.vue` | `/programs/:id` | Authenticated | Program editing, workouts list, settings modal, start/delete |

### 4.2 Composables (`src/composables/`)

| Composable | Responsibility |
| :--- | :--- |
| `useAuth.ts` | Module-scoped auth singleton (`currentUser`, `isAuthenticated`, `authInitialized`, `loading`) wrapping Firebase Auth `onAuthStateChanged`. |
| `useFirebase.ts` | Generic Firestore CRUD & subscription composable (`getAll`, `getById`, `create`, `update`, `remove`, `subscribe`) with `Timestamp` → `Date` conversion. |
| `useWorkoutDetail.ts` | Provide/inject controller for `WorkoutDetailPage`: loads workout, subscribes to exercises, debounced auto-save (`1000ms`), status transitions, progress calculation, and coordinates picker/progress/timer/dialogs. |
| `useExercisePicker.ts` | State and actions for the Add / Swap Exercise modal (append, insert at index, swap existing, duplicate guard, latest weight lookup). |
| `useProgressRecords.ts` | Queries latest weight/duration per exercise and persists workout progress records (with `exerciseRef: DocumentReference`) on completion. For Cardio, only saves new best durations. |
| `useRestTimer.ts` | Countdown timer persisted in `localStorage`, auto-restored on remount, integrated with notifications, sound, and haptics. |
| `useNotifications.ts` | Abstracts local notifications (`@capacitor/local-notifications` on native, Service Worker / Web Notification API on web). |
| `useSound.ts` | Audio playback for the rest timer alarm (`/sounds/alarm.mp3`). |

### 4.3 Services & Stores

- **`src/stores/exerciseStore.ts`**: Single shared real-time subscription to the `exercises` collection to avoid duplicate listeners across views.
- **`src/services/programService.ts`**: Domain wrapper over `useFirebase<Program>(Collections.PROGRAMS)` exposing `getUserPrograms`, `getProgramById`, `createProgram`, `updateProgram`, `deleteProgram`, and `subscribeUserPrograms`.
- **`src/services/workoutDialogs.ts`**: Centralizes Ionic alerts and action sheets (`confirmEndTraining`, `confirmDeleteExercise`, `confirmClearWorkout`, `pickRestTime`).

### 4.4 Helpers (`src/helpers/`)

- **`workout.helper.ts`**: Pure workout math (`createInitialSets`, `getMostCommonWeight`, `calculateWorkoutProgress`, `hasCompletedSets`).
- **`date.helper.ts`**: Week boundaries, date formatting, and workout duration formatting.
- **`capacitor.helper.ts`**: Native filesystem caching and platform-aware utilities.
- **`image-cache.helper.ts`**: Legacy Web CacheStorage fallback for exercise media.

---

## 5. Key Architectural Patterns & Cross-Cutting Concerns

1. **No Pinia**: State is shared via module-scoped reactive refs in composables (`useAuth`) and stores (`exerciseStore`), or scoped via Vue `provide`/`inject` (`useWorkoutDetail`).
2. **Route Protection**: Every route in [src/router/index.ts](../src/router/index.ts) declares `meta.requiresAuth` or `meta.requiresGuest`. The global `beforeEach` guard waits for `authInitialized` before redirecting unauthenticated users to `/login` or authenticated users away from `/login`/`/signup` to `/tabs/workouts`.
3. **Workout Mode Decomposition**: `WorkoutDetailPage.vue` switches between `WorkoutPlannedView.vue`, `WorkoutOngoingView.vue` (Swiper deck with set logging and rest timer), and `WorkoutCompletedView.vue`.
4. **PWA & Native Adaptation**:
   - `vite-plugin-pwa` configures Workbox `autoUpdate`, precaching app assets and applying `CacheFirst` runtime caching for audio (`audio-cache`) and images (`gym-assistant-images`, max 160 entries / 60 days).
   - Native targets use Capacitor (`com.gymass.app`, `webDir: dist`) for filesystem caching, haptics, and local notifications.
5. **Local Firebase Emulators**: Configured in [firebase.json](../firebase.json) on `127.0.0.1` (`auth: 9099`, `firestore: 8080`, `storage: 9199`).

---

## 6. Related Documentation

- [Data Schema & Rules](./data-schema.md)
- [Main User Flows](./flows.md)
- [Testing Guide](./testing.md)
- [Coding Style & Guidelines](./coding-style.md)
- [Firebase Setup Guide](../FIREBASE_SETUP.md)
