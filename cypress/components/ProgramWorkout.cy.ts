import { defineComponent, h } from 'vue';
import { IonAccordionGroup } from '@ionic/vue';
import ProgramWorkout from '@/components/program/ProgramWorkout.vue';
import {
  ExerciseCategory,
  ExerciseType,
  type ProgramWorkoutExercise,
} from '@/types/firebase.types';

const sampleWorkoutExercises: ProgramWorkoutExercise[] = [
  {
    exerciseId: 'ex-1',
    sets: 3,
    reps: 10,
    exercise: {
      id: 'ex-1',
      name: 'Barbell Bench Press',
      category: ExerciseCategory.CHEST,
      type: ExerciseType.FREE_WEIGHTS,
    },
  },
];

function createAccordionWrapper(props: Record<string, unknown>) {
  return defineComponent({
    setup() {
      return () => h(IonAccordionGroup, () => h(ProgramWorkout, props));
    },
  });
}

describe('<ProgramWorkout />', () => {
  it('renders empty state and emits add-exercise and delete-workout', () => {
    const onAddExercise = cy.spy().as('addExercise');
    const onDeleteWorkout = cy.spy().as('deleteWorkout');

    cy.mount(
      createAccordionWrapper({
        exercises: [],
        index: 0,
        onAddExercise,
        onDeleteWorkout,
      }),
    );

    cy.get('ion-accordion [slot="header"]').click();
    cy.contains('No exercises in this workout...').should('be.visible');

    cy.contains('ion-button', 'Add').click();
    cy.get('@addExercise').should('have.been.calledWith', 0);

    cy.contains('ion-button', 'Delete').click();
    cy.get('@deleteWorkout').should('have.been.calledWith', 0);
  });

  it('renders exercises list and sliding delete option', () => {
    const onDeleteExercise = cy.spy().as('deleteExercise');

    cy.mount(
      createAccordionWrapper({
        exercises: sampleWorkoutExercises,
        index: 1,
        onDeleteExercise,
      }),
    );

    cy.get('ion-accordion [slot="header"]').click();
    cy.contains('Barbell Bench Press').should('be.visible');
    cy.contains(ExerciseCategory.CHEST).should('be.visible');

    cy.get('ion-item-option[color="danger"]').click({ force: true });
    cy.get('@deleteExercise').should('have.been.calledWith', 1, 0);
  });
});
