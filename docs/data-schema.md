# Gym Assistant — Data Schema & Security Rules

This document defines the Cloud Firestore data model, TypeScript interfaces (from [src/types/firebase.types.ts](../src/types/firebase.types.ts)), collection schemas, composite indexes, and the **actual** security rules currently configured in the repository.

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    USERS ||--o{ WORKOUTS : logs
    USERS ||--o{ PROGRAMS : creates
    USERS ||--o{ PROGRESS : tracks
    USERS ||--o{ WEEK_PLANS : plans

    EXERCISES ||--o{ WORKOUT_EXERCISES : references
    EXERCISES ||--o{ PROGRAM_WORKOUT_EXERCISES : references
    EXERCISES ||--o{ PROGRESS : targets
    EXERCISES ||--o{ EXERCISES : similar_to

    WORKOUTS ||--|{ WORKOUT_EXERCISES : contains
    WORKOUT_EXERCISES ||--|{ EXERCISE_SETS : logs

    PROGRAMS ||--|{ PROGRAM_WORKOUTS : contains
    PROGRAM_WORKOUTS ||--|{ PROGRAM_WORKOUT_EXERCISES : contains

    USERS {
        string id PK "Firebase Auth UID"
        string userId FK "Auth UID"
        string Name "User full name (PascalCase)"
        string birthDate "ISO date string"
        number height "Height in cm"
        number weight "Weight in kg"
        number bmi "Calculated BMI"
        string bodyComposition "Body type description"
        array weightHistory "WeightHistoryEntry[]"
        date createdAt
        date updatedAt
    }

    EXERCISES {
        string id PK "Firestore document ID"
        string extId "Optional legacy string ID"
        string name "Exercise name"
        string category "ExerciseCategory enum"
        string type "ExerciseType enum"
        string description "Optional overview"
        array howTo "Step-by-step instructions"
        array primaryMuscles "Primary muscle groups"
        array secondaryMuscles "Secondary muscle groups"
        array tips "Form cues and tips"
        array similar "Alternative exercise IDs"
        string picture "Asset path or storage URL"
        string videoUrl "Optional video link"
    }

    WORKOUTS {
        string id PK "Firestore document ID"
        string userId FK "Auth UID"
        date date "Scheduled or performed date"
        string status "Planned | Ongoing | Completed"
        string startTime "Optional ISO string"
        string endTime "Optional ISO string"
        array exercises "WorkoutExercise[]"
        date createdAt
        date updatedAt
    }

    PROGRAMS {
        string id PK "Firestore document ID"
        string userId FK "Auth UID"
        string name "Program name"
        string description "Optional description"
        number workoutsPerWeek "Target frequency"
        string difficultyLevel "Difficulty label"
        boolean isActive "Active flag"
        array workouts "ProgramWorkout[]"
        date createdAt
        date updatedAt
    }

    PROGRESS {
        string id PK "Firestore document ID"
        string userId FK "Auth UID"
        string exerciseId FK "Exercise document ID"
        reference exerciseRef "DocumentReference to exercises/{id}"
        date date "Date of record"
        number weight "Max weight (kg) or duration (min) for cardio"
        date createdAt
        date updatedAt
    }

    WEEK_PLANS {
        string id PK "Firestore document ID"
        string userId FK "Auth UID"
        string weekStart "ISO date of Monday"
        array exercises "Exercise IDs"
        array completed "Completed exercise IDs"
        number exercisesPerWorkout "Target exercises per workout"
        date createdAt
        date updatedAt
    }
```

---

## 2. Firestore Collections (`Collections` Enum)

Defined in [src/types/firebase.types.ts](../src/types/firebase.types.ts):

- `Collections.WORKOUTS = "workouts"`
- `Collections.USERS = "users"`
- `Collections.EXERCISES = "exercises"`
- `Collections.WEEK_PLANS = "week_plans"`
- `Collections.PROGRESS = "progress"`
- `Collections.PROGRAMS = "programs"`

All documents extend `FirestoreDocument`:
```typescript
export interface FirestoreDocument {
  id: string;
  createdAt?: Date;
  updatedAt?: Date;
}
```

### 2.1 `users` (`PersonalData` / `UserProfile`)
*Document ID*: Matches the user's Firebase Auth `UID`.

Currently, `PersonalData` is actively stored in `users`:

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `string` | Yes | Document ID (Auth UID). |
| `userId` | `string` | Yes | Firebase Auth UID. |
| `Name` | `string` | Yes | Display/full name (PascalCase — see Section 3). |
| `birthDate` | `string` | Yes | Date string (e.g. `YYYY-MM-DD`). |
| `height` | `number` | Yes | Height in centimeters. |
| `weight` | `number` | Yes | Current weight in kilograms. |
| `bmi` | `number` | Yes | Calculated Body Mass Index. |
| `bodyComposition` | `string` | Yes | Physique description. |
| `weightHistory` | `WeightHistoryEntry[]` | Yes | `{ date: string; weight: number }[]`. |
| `createdAt` / `updatedAt` | `Date` | No | Managed timestamps. |

> **Note:** `UserProfile` (`displayName`, `email`, `photoURL?`, `goals?`, `preferences?`) is also declared in `firebase.types.ts` but is not currently persisted separately from `PersonalData`.

### 2.2 `exercises` (`Exercise`)
Shared global catalog of exercises.

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `string` | Yes | Firestore document ID. |
| `extId` | `string` | No | Stable legacy identifier for image assets / seeding. |
| `name` | `string` | Yes | Exercise name. |
| `category` | `ExerciseCategory` | Yes | `"Chest" \| "Back" \| "Shoulders" \| "Biceps" \| "Triceps" \| "Legs" \| "Abs" \| "Cardio"`. |
| `type` | `ExerciseType` | Yes | `"Free weights" \| "Machines" \| "Cable Machine" \| "No Equipment"`. |
| `description` | `string` | No | Exercise overview. |
| `howTo` | `string[]` | No | Execution steps. |
| `primaryMuscles` | `string[]` | No | Primary targeted muscles. |
| `secondaryMuscles` | `string[]` | No | Assisting muscles. |
| `tips` | `string[]` | No | Coaching cues and safety tips. |
| `similar` | `string[]` | No | Alternative exercise IDs. |
| `picture` | `string` | No | Local asset path or Firebase Storage URL. |
| `videoUrl` | `string` | No | Optional demonstration video URL. |

### 2.3 `workouts` (`Workout`)

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `string` | Yes | Document ID. |
| `userId` | `string` | Yes | Owner's Firebase Auth UID. |
| `date` | `Date` | Yes | Scheduled or performed date. |
| `status` | `WorkoutStatus` | Yes | `"Planned" \| "Ongoing" \| "Completed"`. |
| `startTime` | `string` | No | ISO timestamp when started. |
| `endTime` | `string` | No | ISO timestamp when completed. |
| `exercises` | `WorkoutExercise[]` | Yes | Embedded workout exercises and sets. |

Embedded types:
```typescript
export interface ExerciseSet {
  weight: number;      // Weight in kg (or duration in min for Cardio)
  reps: number;        // Repetitions performed (0 for Cardio)
  isCompleted: boolean;
}

export interface WorkoutExercise {
  exerciseId: string;
  exercise?: Exercise; // Client-side hydration
  sets: ExerciseSet[];
  order?: number;
}
```

### 2.4 `programs` (`Program`)

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `string` | Yes | Document ID. |
| `userId` | `string` | Yes | Owner's Firebase Auth UID. |
| `name` | `string` | Yes | Program name. |
| `description` | `string` | No | Program goals and overview. |
| `workoutsPerWeek` | `number` | Yes | Planned weekly frequency. |
| `difficultyLevel` | `string` | Yes | Difficulty level (e.g. Beginner, Intermediate, Advanced). |
| `isActive` | `boolean` | Yes | Whether this is the active program. |
| `workouts` | `ProgramWorkout[]` | Yes | Nested workout templates. |

Embedded types:
```typescript
export interface ProgramWorkoutExercise {
  exerciseId: string;
  exercise?: Exercise;
  sets: number;
  reps: number;
  order?: number;
}

export interface ProgramWorkout {
  id: string;
  name: string;
  exercises: ProgramWorkoutExercise[];
}
```

### 2.5 `progress` (`Progress`)

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `string` | Yes | Document ID. |
| `userId` | `string` | Yes | Owner's Firebase Auth UID. |
| `exerciseId` | `string` | Yes | Target exercise document ID (for querying). |
| `exerciseRef` | `DocumentReference` | Yes | Firestore reference to `exercises/{exerciseId}`. |
| `date` | `Date` | Yes | Date of recorded achievement. |
| `weight` | `number` | Yes | Most common weight in kg (or max duration in min for Cardio). |

### 2.6 `week_plans` (`WeekPlan`)

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `string` | Yes | Document ID. |
| `userId` | `string` | Yes | Owner's Firebase Auth UID. |
| `weekStart` | `string` | Yes | ISO date string of the Monday starting the week. |
| `exercises` | `string[]` | Yes | Array of planned exercise IDs. |
| `completed` | `string[]` | No | Array of completed exercise IDs. |
| `exercisesPerWorkout` | `number` | No | Number of exercises to assign per workout. |

---

## 3. Known Data Model & Seed Issues

1. **Cardio Overload**: `ExerciseSet.weight` and `Progress.weight` store duration (minutes) when `category === ExerciseCategory.CARDIO`.
2. **Casing Inconsistency**: `PersonalData.Name` uses PascalCase while all other fields use camelCase.
3. **Separate `UserProfile` vs `PersonalData`**: Both interfaces exist in `firebase.types.ts` (tracked for Account View improvements in issue `#11`).
4. **Seeder Import Path & `similar` Mapping**: [data/seed.ts](../data/seed.ts) imports `./templates`, whereas the templates file is located at `src/data/templates.ts`. Additionally, `similar` references `extId` strings rather than resolved Firestore document IDs (tracked in issue `#13`).

---

## 4. Recommended Composite Indexes

The repository does not currently commit a `firestore.indexes.json` file, and [firebase.json](../firebase.json) only configures `firestore.rules`. For production queries using `where` + `orderBy`, the following composite indexes are recommended:

- `workouts`: `userId` (ASC), `date` (ASC)
- `programs`: `userId` (ASC), `createdAt` (DESC) — used by `programService.getUserPrograms` and `subscribeUserPrograms`
- `progress`: `userId` (ASC), `exerciseId` (ASC), `date` (DESC)

---

## 5. Actual Security Rules

### 5.1 Firestore Rules ([firestore.rules](../firestore.rules))

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

> **Security Note:** Current `firestore.rules` only require authentication (`request.auth != null`) and do **not** enforce per-user document ownership (`resource.data.userId == request.auth.uid`) or read-only protection for `exercises`. Tightening these rules to ownership-based access is recommended before multi-user production scaling.

### 5.2 Storage Rules ([storage.rules](../storage.rules))

```javascript
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

Storage currently allows public reads (for exercise media assets) and authenticated writes across all paths.
