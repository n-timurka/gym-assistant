# Testing Guide — Gym Assistant

This guide documents all test suites, commands, emulator workflows, and directory conventions in **Gym Assistant**.

---

## 1. Quick Command Reference

All scripts are defined in [package.json](../package.json):

| Script | Runner | Purpose |
| :--- | :--- | :--- |
| `npm run test:unit` | Vitest | Run all unit tests once |
| `npm run test:unit:watch` | Vitest | Run unit tests in watch mode |
| `npm run test:unit:coverage` | Vitest (V8) | Run unit tests with coverage report |
| `npm run test:component` | Cypress | Run Cypress component tests headless |
| `npm run test:component:open` | Cypress | Open interactive Cypress component runner |
| `npm run test:e2e` | Cypress | Run Cypress E2E tests headless (requires app + emulators running) |
| `npm run test:e2e:open` | Cypress | Open interactive Cypress E2E runner |
| `npm run test:e2e:ci` | Firebase Emulators + Cypress | Boot Auth/Firestore/Storage emulators (`demo-my-app`), start `dev:e2e`, and run E2E in Chrome |
| `npm run test:all` | Combined | Run `test:unit`, `test:e2e`, and `test:component` sequentially |
| `npm run emulators` | Firebase CLI | Start Auth, Firestore, and Storage emulators locally |
| `npm run dev:e2e` | Vite | Start dev server in `e2e` mode on `http://127.0.0.1:5173` |
| `npm run lint` | ESLint | Lint the entire repository |
| `npm run typecheck` | `vue-tsc` | Type-check without emitting build artifacts |

---

## 2. Unit Tests (Vitest)

Configured in [vite.config.ts](../vite.config.ts) with `globals: true`, `environment: "jsdom"`, and mock `VITE_FIREBASE_*` environment variables targeting `demo-my-app`.

Directory layout:
- `tests/fixtures/` — Shared fixtures (`ionicStubs.ts`, `mockAuth.ts`, `seedData.fixture.ts`).
- `tests/unit/components/` — Component unit tests.
- `tests/unit/composables/` — Composable tests (`useExercisePicker`, `useProgressRecords`, `useWorkoutDetail`).
- `tests/unit/helpers/` — Pure helper tests (`capacitor.helper`, `date.helper`, `workout.helper`).
- `tests/unit/services/` — Service tests (`programService`, `workoutDialogs`).
- `tests/unit/stores/` — Store tests (`exerciseStore`).
- `tests/unit/views/` — View-level unit tests (`AccountPage`, `ExercisesPage`, `ExerciseDetailPage`, `LoginPage`, `ProgramsPage`, `ProgramDetailPage`, `SignupPage`, `WorkoutsPage`, `WorkoutDetailPage`).

---

## 3. Component Tests (Cypress)

Configured in [cypress.config.ts](../cypress.config.ts) with `specPattern: 'cypress/components/**/*.cy.ts'`.

A custom Vite plugin (`cypressComponentMocksPlugin`) aliases `@/composables/useFirebase` and `@/composables/useAuth` to `cypress/support/componentMocks.ts`, allowing Ionic/Vue components and views to be mounted in isolation without a live Firebase backend.

Directory layout:
- `cypress/components/*.cy.ts` — 21 component specs covering labels, modals, cards, navigation, and pages.
- `cypress/support/component.ts`, `cypress/support/component-index.html`, `cypress/support/componentMocks.ts`.

---

## 4. End-to-End Tests (Cypress + Firebase Emulators)

Configured in [cypress.config.ts](../cypress.config.ts) with `specPattern: 'cypress/e2e/**/*.cy.{js,ts}'` and `baseUrl: 'http://localhost:5173'`.

Local emulator ports from [firebase.json](../firebase.json):
- **Auth**: `127.0.0.1:9099`
- **Firestore**: `127.0.0.1:8080`
- **Storage**: `127.0.0.1:9199`
- **Project ID**: `demo-my-app`

### Running E2E Locally
Option A (single CI-style command):
```bash
npm run test:e2e:ci
```

Option B (two terminals for interactive debugging):
```bash
# Terminal 1: start Firebase emulators
npm run emulators

# Terminal 2: start Vite in e2e mode
npm run dev:e2e

# Terminal 3: run or open Cypress
npm run test:e2e:open
```

Directory layout:
- `cypress/e2e/*.cy.ts` — Specs covering `account`, `auth`, `exercises`, `exercise-detail`, `programs`, `program-detail`, `workouts`, `workout-detail-planned`, `workout-detail-ongoing`, and `workout-detail-completed`.
- `cypress/support/e2e.ts`, `commands.ts`, `tasks.ts`, `mockWorkoutDetail.ts`.

> **Safety Rule:** Never run tests against production Firebase projects. Always use `demo-my-app` via the local Firebase Emulators.
