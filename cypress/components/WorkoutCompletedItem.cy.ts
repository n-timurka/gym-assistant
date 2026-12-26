import WorkoutCompletedItem from '@/components/workout/WorkoutCompletedItem.vue';
import {
  ExerciseCategory,
  ExerciseType,
  type WorkoutExercise,
} from '@/types/firebase.types';

function makeExercise(completed: number, total: number): WorkoutExercise {
  return {
    exerciseId: 'ex-1',
    sets: Array.from({ length: total }, (_, i) => ({
      weight: 70,
      reps: 10,
      isCompleted: i < completed,
    })),
    exercise: {
      id: 'ex-1',
      extId: 'bench-press',
      name: 'Barbell Bench Press',
      category: ExerciseCategory.CHEST,
      type: ExerciseType.FREE_WEIGHTS,
    },
  };
}

describe('<WorkoutCompletedItem />', () => {
  it('renders completedSetsCount / total sets and shows checkmark icon when all sets are completed', () => {
    cy.mount(WorkoutCompletedItem, {
      props: {
        exercise: makeExercise(3, 3),
      },
    });

    cy.contains('Barbell Bench Press').should('be.visible');
    cy.contains('.sets-summary', '3 / 3 sets').should('be.visible');
    cy.get('ion-icon.ion-color-success').should('be.visible');
  });

  it('hides checkmark icon when not all sets are completed', () => {
    cy.mount(WorkoutCompletedItem, {
      props: {
        exercise: makeExercise(1, 3),
      },
    });

    cy.contains('.sets-summary', '1 / 3 sets').should('be.visible');
    cy.get('ion-icon.ion-color-success').should('not.exist');
  });
});
