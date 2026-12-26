import WorkoutExerciseCard from '@/components/workout/WorkoutExerciseCard.vue';
import {
  ExerciseCategory,
  ExerciseType,
  type WorkoutExercise,
} from '@/types/firebase.types';

function makeStrengthExercise(): WorkoutExercise {
  return {
    exerciseId: 'ex-1',
    sets: [
      { weight: 60, reps: 10, isCompleted: false },
      { weight: 60, reps: 10, isCompleted: false },
    ],
    exercise: {
      id: 'ex-1',
      name: 'Barbell Bench Press',
      category: ExerciseCategory.CHEST,
      type: ExerciseType.FREE_WEIGHTS,
    },
  };
}

function makeCardioExercise(): WorkoutExercise {
  return {
    exerciseId: 'ex-cardio',
    sets: [{ weight: 25, reps: 0, isCompleted: false }],
    exercise: {
      id: 'ex-cardio',
      name: 'Treadmill Run',
      category: ExerciseCategory.CARDIO,
      type: ExerciseType.MACHINES,
    },
  };
}

describe('<WorkoutExerciseCard />', () => {
  it('renders strength columns, updates weight/reps, and emits add/remove/completion/timer', () => {
    const onAddSet = cy.spy().as('addSet');
    const onRemoveSet = cy.spy().as('removeSet');
    const onUpdateSet = cy.spy().as('updateSet');
    const onTimerRequested = cy.spy().as('timerRequested');

    cy.mount(WorkoutExerciseCard, {
      props: {
        exercise: makeStrengthExercise(),
        onAddSet,
        onRemoveSet,
        onUpdateSet,
        onTimerRequested,
      },
    });

    cy.get('.sets-header').should('contain', 'kg').and('contain', 'Reps');
    cy.get('.set-row').should('have.length', 2);

    // Add Set
    cy.contains('ion-button', '+ Add Set').click();
    cy.get('@addSet').should('have.been.calledWith', 2);

    // Remove Set
    cy.get('.set-row').first().find('ion-button[color="danger"]').click();
    cy.get('@removeSet').should('have.been.calledWith', 1, 1);

    // Update weight and reps
    cy.get('.set-row').first().find('ion-input').first().find('input').clear();
    cy.get('.set-row').first().find('ion-input').first().find('input').type('75');
    cy.get('.set-row').first().find('ion-input').last().find('input').clear();
    cy.get('.set-row').first().find('ion-input').last().find('input').type('12');

    // Check Done checkbox -> emits update-set and timer-requested
    cy.get('.set-row').first().find('ion-checkbox').click();
    cy.get('@updateSet').should('have.been.called');
    cy.get('@timerRequested').should('have.been.calledOnce');
  });

  it('renders cardio columns without Reps or + Add Set button', () => {
    cy.mount(WorkoutExerciseCard, {
      props: {
        exercise: makeCardioExercise(),
      },
    });

    cy.get('.sets-header')
      .should('have.class', 'cardio-header')
      .and('contain', 'Time (min)')
      .and('not.contain', 'Reps');
    cy.contains('ion-button', '+ Add Set').should('not.exist');
    cy.get('.set-row ion-button[color="danger"]').should('not.exist');
  });
});
