import ProgramDetailPage from '@/views/ProgramDetailPage.vue';
import { setMockCollection } from '../support/componentMocks';
import {
  Collections,
  ExerciseCategory,
  ExerciseType,
  type Exercise,
  type Program,
} from '@/types/firebase.types';

const sampleExercises: Exercise[] = [
  {
    id: 'ex-1',
    name: 'Barbell Bench Press',
    category: ExerciseCategory.CHEST,
    type: ExerciseType.FREE_WEIGHTS,
  },
];

describe('<ProgramDetailPage />', () => {
  it('renders program header, status, difficulty, and empty workouts state', () => {
    const emptyProgram: Program = {
      id: 'prog-empty',
      userId: 'user-1',
      name: 'Empty Split',
      description: 'Plan your workouts',
      workoutsPerWeek: 3,
      difficultyLevel: 'Beginner',
      isActive: true,
      workouts: [],
    };
    setMockCollection(Collections.PROGRAMS, [emptyProgram]);
    setMockCollection(Collections.EXERCISES, sampleExercises);

    cy.mount(ProgramDetailPage, { route: '/programs/prog-empty' });

    cy.contains('h1', 'Empty Split').should('be.visible');
    cy.contains('ion-badge', 'Active').should('be.visible');
    cy.contains('Beginner').should('be.visible');
    cy.contains('h2', 'Workouts').should('contain', '0');
    cy.contains('No workouts yet').should('be.visible');
  });

  it('renders not-found state when program does not exist', () => {
    setMockCollection(Collections.PROGRAMS, []);
    cy.mount(ProgramDetailPage, { route: '/programs/missing-id' });
    cy.contains('Program not found...').should('be.visible');
  });

  it('renders workout accordions and opens AddExerciseModal to add an exercise', () => {
    const programWithWorkout: Program = {
      id: 'prog-1',
      userId: 'user-1',
      name: 'Strength Plan',
      workoutsPerWeek: 3,
      difficultyLevel: 'Intermediate',
      isActive: false,
      workouts: [
        {
          id: 'pw-1',
          name: 'Workout 1',
          exercises: [],
        },
      ],
    };

    setMockCollection(Collections.PROGRAMS, [programWithWorkout]);
    setMockCollection(Collections.EXERCISES, sampleExercises);

    cy.mount(ProgramDetailPage, { route: '/programs/prog-1' });

    cy.contains('h2', 'Workouts').should('contain', '1');
    cy.contains('Workout 1').should('be.visible').click();
    cy.contains('No exercises in this workout...').should('be.visible');

    cy.contains('ion-button', 'Add').click();
    cy.get('ion-modal').contains('ion-title', 'Add Exercise').should('be.visible');
    cy.get('ion-modal').contains('ion-item', 'Barbell Bench Press').click();

    cy.contains('Barbell Bench Press').should('be.visible');
  });
});
