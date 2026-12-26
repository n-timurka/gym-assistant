import WorkoutPlannedView from '@/components/workout/WorkoutPlannedView.vue';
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
    name: 'Barbell Bench Press',
    category: ExerciseCategory.CHEST,
    type: ExerciseType.FREE_WEIGHTS,
  },
  {
    id: 'ex-2',
    name: 'Barbell Squat',
    category: ExerciseCategory.LEGS,
    type: ExerciseType.FREE_WEIGHTS,
  },
];

describe('<WorkoutPlannedView />', () => {
  it('renders empty state and triggers Add Exercise and Add Workout actions', () => {
    const ctx = createMockWorkoutDetailContext({
      exercises: sampleExercises,
    });

    cy.mount(WorkoutPlannedView, {
      global: {
        provide: {
          [WORKOUT_DETAIL_KEY as symbol]: ctx,
        },
      },
    });

    cy.contains('No exercises added yet.').should('be.visible');
    cy.contains('ion-button', 'Add Exercise').click();
    cy.get('@openAddModal').should('have.been.calledOnce');
    cy.get('ion-modal').contains('ion-button', 'Close').click();
    cy.get('ion-modal').should('not.be.visible');

    cy.contains('ion-button', 'Add Workout').click();
    cy.get('ion-modal').contains('Add Workout').should('be.visible');
  });

  it('renders exercise accordions, supports deleting an exercise and clearing the workout', () => {
    const ctx = createMockWorkoutDetailContext({
      exercises: sampleExercises,
      workout: {
        id: 'w-1',
        userId: 'user-1',
        date: new Date(),
        status: WorkoutStatus.PLANNED,
        exercises: [
          {
            exerciseId: 'ex-1',
            order: 0,
            sets: [{ weight: 60, reps: 10, isCompleted: false }],
          },
          {
            exerciseId: 'ex-2',
            order: 1,
            sets: [{ weight: 100, reps: 5, isCompleted: false }],
          },
        ],
      },
    });

    cy.mount(WorkoutPlannedView, {
      global: {
        provide: {
          [WORKOUT_DETAIL_KEY as symbol]: ctx,
        },
      },
    });

    cy.get('ion-reorder-group').should('exist');
    cy.get('ion-accordion').should('have.length', 2);
    cy.contains('Barbell Bench Press').should('be.visible');
    cy.contains('Barbell Squat').should('be.visible');

    // Expand first accordion and click Delete Exercise
    cy.get('ion-accordion').first().find('[slot="header"]').click();
    cy.get('ion-accordion').first().contains('ion-button', 'Delete Exercise').click();
    cy.get('@deleteExercise').should('have.been.calledWith', 0);

    // Click Clear Workout
    cy.contains('ion-button', 'Clear Workout').click();
    cy.get('@clearWorkout').should('have.been.calledOnce');
  });
});
