import AddExerciseModal from '@/components/workout/AddExerciseModal.vue';
import {
  ExerciseCategory,
  ExerciseType,
  type Exercise,
} from '@/types/firebase.types';

const sampleExercises: Exercise[] = [
  {
    id: 'ex-chest-1',
    name: 'Barbell Bench Press',
    category: ExerciseCategory.CHEST,
    type: ExerciseType.FREE_WEIGHTS,
  },
  {
    id: 'ex-chest-2',
    name: 'Chest Fly Machine',
    category: ExerciseCategory.CHEST,
    type: ExerciseType.MACHINES,
  },
  {
    id: 'ex-back-1',
    name: 'Lat Pulldown',
    category: ExerciseCategory.BACK,
    type: ExerciseType.CABLE_MACHINE,
  },
];

describe('<AddExerciseModal />', () => {
  it('supports category selection, disabled already-added exercises, and emitting selection', () => {
    const onAddExercise = cy.spy().as('addExercise');
    const onClose = cy.spy().as('close');

    cy.mount(AddExerciseModal, {
      props: {
        isOpen: true,
        allExercises: sampleExercises,
        isExerciseInWorkout: (id: string | number) => id === 'ex-chest-1',
        onAddExercise,
        onClose,
      },
    });

    cy.contains('ion-title', 'Add Exercise').should('be.visible');
    cy.contains('ion-item', 'Barbell Bench Press').should('have.attr', 'disabled');
    cy.contains('ion-item', 'Chest Fly Machine').should('not.have.attr', 'disabled');

    // Switch category chip to Back
    cy.contains('ion-chip', ExerciseCategory.BACK).click();
    cy.contains('ion-list-header', ExerciseCategory.BACK).should('be.visible');
    cy.contains('ion-item', 'Lat Pulldown').click();

    cy.get('@addExercise').should('have.been.calledWith', 'ex-back-1');
    cy.get('@close').should('have.been.called');
  });

  it('displays Swap Exercise title when isSwapping is true', () => {
    cy.mount(AddExerciseModal, {
      props: {
        isOpen: true,
        isSwapping: true,
        allExercises: sampleExercises,
        isExerciseInWorkout: () => false,
      },
    });

    cy.contains('ion-title', 'Swap Exercise').should('be.visible');
  });
});
