# Gym Assistant

Gym Assistant is a cross-platform fitness tracking application built with **Ionic Vue 9**, **Vue 3**, **TypeScript**, **Capacitor 8**, and **Firebase 13** (with PWA support via `vite-plugin-pwa`). It helps you plan workouts, track active training sessions with a built-in rest timer, manage programs, and browse a detailed exercise library.

## Features

- **Workout Management & Weekly Planning**: Create, schedule, and review workouts across weeks and days.
- **Active Training Mode**: Step through planned, ongoing (swipeable Swiper card deck), and completed workout views with live progress tracking and debounced auto-save.
- **Rest Timer & Notifications**: Persistent countdown timer (`localStorage`) with floating modal across tabs, audio alarm, haptics, and native/web notifications.
- **Programs**: Create and manage reusable multi-workout training programs with target sets/reps, frequency, and difficulty level.
- **Exercise Library & Similar Suggestions**: Browse and filter exercises by category and equipment type, view instructions/muscles/tips, swap exercises on the fly, and see similar alternatives.
- **Progress Tracking**: Automatically records workout progress (strength weights and cardio best times) per exercise.
- **Account & Body Metrics**: Manage personal data, BMI calculation, and weight history.
- **PWA & Mobile Ready**: Installable Progressive Web App with Workbox runtime caching and Capacitor 8 plugins (`@capacitor/filesystem`, `@capacitor/haptics`, `@capacitor/local-notifications`).
- **Authentication**: Email/password accounts powered by Firebase Authentication with route guards.

## Tech Stack

- **UI**: Vue `^3.5.44`, Ionic Vue `^9.0.10`, Ionicons `^8.1.0`, Swiper `^14.3.0`
- **Routing & Language**: Vue Router `^4.5.0`, TypeScript `~5.9.0`
- **Build & PWA**: Vite `^8.3.5`, `vite-plugin-pwa ^2.0.0`, `vue-tsc ^2.2.12`
- **Native**: Capacitor `^8.6.0`
- **Backend**: Firebase `^13.1.0` (Authentication, Cloud Firestore, Cloud Storage, Hosting)
- **Testing**: Vitest `^5.0.5`, Vue Test Utils `^2.4.11`, Cypress `^16.3.0`

## Demo

Live demo: [https://gym-assistant-2e9f7.web.app/](https://gym-assistant-2e9f7.web.app/)

## Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended)
- [npm](https://www.npmjs.com/)
- A [Firebase](https://firebase.google.com/) project (or local Firebase Emulators for development/testing)

## Installation & Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/n-timurka/gym-assistant.git
   cd gym-assistant
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your Firebase web app credentials:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```
   See [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) for detailed Firebase setup instructions.

4. **Database seeding (optional)**
   A seeding CLI script exists at [data/seed.ts](./data/seed.ts). Note that `data/seed.ts` currently imports `./templates` instead of `../src/data/templates` and does not yet remap `similar` IDs from `extId` (tracked in issue `#13`).

## Common Scripts

```bash
npm run dev                  # Start Vite dev server
npm run build                # Type-check and build production bundle to dist/
npm run preview              # Preview production build locally
npm run typecheck            # Run vue-tsc --noEmit
npm run lint                 # Run ESLint across the repo
npm run lint:fix             # Auto-fix ESLint issues

# Testing & Emulators
npm run emulators            # Start Auth/Firestore/Storage emulators (demo-my-app)
npm run test:unit            # Run Vitest unit tests
npm run test:unit:watch      # Run Vitest in watch mode
npm run test:unit:coverage   # Run Vitest with V8 coverage
npm run test:component       # Run Cypress component tests
npm run test:e2e             # Run Cypress E2E tests
npm run test:e2e:ci          # Start emulators + dev:e2e + run Cypress E2E in Chrome
npm run test:all             # Run unit, E2E, and component suites

# Deployment
npm run firebase:deploy      # Deploy dist/ to Firebase Hosting
```

## Documentation

- **[Architecture](./docs/architecture.md)**: System overview, exact dependency versions, directory layout, and module inventory.
- **[Data Schema & Security Rules](./docs/data-schema.md)**: Firestore collections, TypeScript types, recommended indexes, and actual `firestore.rules` / `storage.rules`.
- **[Main User Flows](./docs/flows.md)**: End-to-end flows for auth, planning, workouts, exercises, programs, and account.
- **[Testing Guide](./docs/testing.md)**: Vitest unit tests, Cypress component tests, Cypress E2E tests, and Firebase Emulator setup.
- **[Coding Style](./docs/coding-style.md)**: TypeScript, Vue 3, Ionic, and clean code conventions.
- **[Firebase Setup](./FIREBASE_SETUP.md)**: Firebase project setup and configuration.
- **[GitHub Issues Index](./docs/planning/github-issues.md)**: Authoritative task tracker.

## Contributing

Contributions are welcome! Please open an issue or submit a Pull Request.

## License

This project is licensed under the MIT License.
