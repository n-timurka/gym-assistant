import ExerciseListItem from '@/components/ExerciseListItem.vue';
import {
  ExerciseCategory,
  ExerciseType,
  type Exercise,
} from '@/types/firebase.types';

const sampleExercise: Exercise = {
  id: 'ex-1',
  extId: 'bench-press',
  name: 'Barbell Bench Press',
  category: ExerciseCategory.CHEST,
  type: ExerciseType.FREE_WEIGHTS,
};

describe('<ExerciseListItem />', () => {
  it('renders exercise name, category label, and type label by default', () => {
    cy.mount(ExerciseListItem, {
      props: {
        exercise: sampleExercise,
      },
    });

    cy.contains('h2', 'Barbell Bench Press').should('be.visible');
    cy.contains(ExerciseCategory.CHEST).should('be.visible');
    cy.contains(ExerciseType.FREE_WEIGHTS).should('be.visible');
  });

  it('hides category label when displayCategory is false', () => {
    cy.mount(ExerciseListItem, {
      props: {
        exercise: sampleExercise,
        displayCategory: false,
      },
    });

    cy.contains('h2', 'Barbell Bench Press').should('be.visible');
    cy.contains(ExerciseCategory.CHEST).should('not.exist');
    cy.contains(ExerciseType.FREE_WEIGHTS).should('be.visible');
  });
});
