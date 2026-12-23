import WorkoutCompletedView from '@/components/workout/WorkoutCompletedView.vue';
import { WORKOUT_DETAIL_KEY } from '@/composables/useWorkoutDetail';
import { createMockWorkoutDetailContext } from '../support/mockWorkoutDetail';
import {
  ExerciseCategory,
  ExerciseType,
  WorkoutStatus,
  type Exercise,
} from '@/types/firebase.types';

const sampleExercises: Exercise[] = [
  {
    id: 'ex-1',
    extId: 'bench-press',
    name: 'Barbell Bench Press',
    category: ExerciseCategory.CHEST,
    type: ExerciseType.FREE_WEIGHTS,
  },
  {
    id: 'ex-2',
    extId: 'squat',
    name: 'Barbell Squat',
    category: ExerciseCategory.LEGS,
    type: ExerciseType.FREE_WEIGHTS,
  },
];

describe('<WorkoutCompletedView />', () => {
  it('renders Workout Summary metrics (Time, Exercises, Sets) and completed item list', () => {
    const ctx = createMockWorkoutDetailContext({
      exercises: sampleExercises,
      workoutDuration: 52,
      workout: {
        id: 'w-completed',
        userId: 'user-1',
        date: new Date(2026, 4, 15, 12, 0, 0),
        status: WorkoutStatus.COMPLETED,
        startTime: '2026-05-15T10:00:00.000Z',
        endTime: '2026-05-15T10:52:00.000Z',
        exercises: [
          {
            exerciseId: 'ex-1',
            sets: [
              { weight: 80, reps: 10, isCompleted: true },
              { weight: 80, reps: 10, isCompleted: true },
            ],
          },
          {
            exerciseId: 'ex-2',
            sets: [
              { weight: 100, reps: 8, isCompleted: true },
              { weight: 100, reps: 8, isCompleted: false },
            ],
          },
        ],
      },
    });

    cy.mount(WorkoutCompletedView, {
      global: {
        provide: {
          [WORKOUT_DETAIL_KEY as symbol]: ctx,
        },
      },
    });

    cy.contains('ion-card-title', 'Workout Summary').should('be.visible');
    cy.contains('ion-item', 'Time').should('contain', '52 min.');
    cy.contains('ion-item', 'Exercises').should('contain', '2');
    cy.contains('ion-item', 'Sets').should('contain', '3');

    cy.contains('Barbell Bench Press').should('be.visible');
    cy.contains('2 / 2 sets').should('be.visible');
    cy.contains('Barbell Squat').should('be.visible');
    cy.contains('1 / 2 sets').should('be.visible');
  });
});
