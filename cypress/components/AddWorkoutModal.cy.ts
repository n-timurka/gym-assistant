import AddWorkoutModal from '@/components/workout/AddWorkoutModal.vue';
import { setMockCollection } from '../support/componentMocks';
import {
  Collections,
  ExerciseCategory,
  ExerciseType,
  type Exercise,
  type Program,
} from '@/types/firebase.types';

const exercises: Exercise[] = [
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

const programs: Program[] = [
  {
    id: 'prog-1',
    userId: 'user-1',
    name: 'Full Body Split',
    workoutsPerWeek: 3,
    difficultyLevel: 'Beginner',
    isActive: true,
    workouts: [
      {
        id: 'pw-1',
        name: 'Day A',
        exercises: [
          { exerciseId: 'ex-1', sets: 3, reps: 10 },
          { exerciseId: 'ex-2', sets: 3, reps: 8 },
        ],
      },
    ],
  },
];

describe('<AddWorkoutModal />', () => {
  it('displays seeded programs/workouts and emits select-workout when Add is clicked', () => {
    setMockCollection(Collections.EXERCISES, exercises);
    setMockCollection(Collections.PROGRAMS, programs);

    const onSelectWorkout = cy.spy().as('selectWorkout');
    const onUpdateModel = cy.spy().as('updateModel');

    cy.mount(AddWorkoutModal, {
      props: {
        modelValue: true,
        onSelectWorkout,
        'onUpdate:modelValue': onUpdateModel,
      },
    });

    cy.get('ion-modal').should('be.visible');
    cy.contains('ion-title', 'Add Workout').should('be.visible');
    cy.get('ion-modal ion-accordion [slot="header"]').first().click();
    cy.contains('ion-modal [slot="header"]', 'Workout 1').should('be.visible').click();
    cy.contains('Barbell Bench Press').should('be.visible');

    cy.contains('ion-item', 'Add').click();
    cy.get('@selectWorkout').should('have.been.calledWith', ['ex-1', 'ex-2']);

    cy.contains('ion-button', 'Close').click();
    cy.get('@updateModel').should('have.been.calledWith', false);
  });
});
