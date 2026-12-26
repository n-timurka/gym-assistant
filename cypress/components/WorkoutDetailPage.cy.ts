import WorkoutDetailPage from '@/views/WorkoutDetailPage.vue';
import { WORKOUT_DETAIL_KEY } from '@/composables/useWorkoutDetail';
import { createMockWorkoutDetailContext } from '../support/mockWorkoutDetail';
import {
  ExerciseCategory,
  ExerciseType,
  WorkoutStatus,
  type Exercise,
} from '@/types/firebase.types';

const sampleExercise: Exercise = {
  id: 'ex-1',
  name: 'Barbell Bench Press',
  category: ExerciseCategory.CHEST,
  type: ExerciseType.FREE_WEIGHTS,
};

describe('<WorkoutDetailPage />', () => {
  it('renders planned state with FAB and Start Training button', () => {
    const ctx = createMockWorkoutDetailContext({
      exercises: [sampleExercise],
      workout: {
        id: 'w-1',
        userId: 'user-1',
        date: new Date(2026, 4, 15, 12, 0, 0),
        status: WorkoutStatus.PLANNED,
        exercises: [
          {
            exerciseId: 'ex-1',
            order: 0,
            sets: [{ weight: 60, reps: 10, isCompleted: false }],
          },
        ],
      },
    });

    cy.mount(WorkoutDetailPage, {
      route: '/workouts/w-1',
      global: {
        provide: {
          [WORKOUT_DETAIL_KEY as symbol]: ctx,
        },
      },
    });

    cy.contains('Barbell Bench Press').should('be.visible');
    cy.get('ion-fab-button').should('be.visible').click();
    cy.get('@openAddModal').should('have.been.calledOnce');
    cy.get('ion-modal').contains('ion-button', 'Close').click();
    cy.get('ion-modal').should('not.be.visible');

    cy.get('ion-footer ion-button[color="success"]')
      .should('be.visible')
      .and('contain', 'Start Training')
      .click();
    cy.get('@startTraining').should('have.been.calledOnce');
  });
});
