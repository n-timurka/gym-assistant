import ExerciseDetailPage from '@/views/ExerciseDetailPage.vue';
import { setMockAuthUser, setMockCollection } from '../support/componentMocks';
import {
  Collections,
  ExerciseCategory,
  ExerciseType,
  type Exercise,
  type Progress,
} from '@/types/firebase.types';

const strengthExercise: Exercise = {
  id: 'ex-bench',
  extId: 'bench-press',
  name: 'Barbell Bench Press',
  category: ExerciseCategory.CHEST,
  type: ExerciseType.FREE_WEIGHTS,
  description: 'Classic chest compound movement.',
  primaryMuscles: ['Pectoralis Major'],
  secondaryMuscles: ['Triceps', 'Anterior Deltoid'],
  howTo: ['Lie flat on the bench', 'Lower bar to chest and press'],
  similar: ['ex-fly'],
};

const flyExercise: Exercise = {
  id: 'ex-fly',
  extId: 'chest-fly',
  name: 'Chest Fly Machine',
  category: ExerciseCategory.CHEST,
  type: ExerciseType.MACHINES,
};

const cardioExercise: Exercise = {
  id: 'ex-run',
  extId: 'treadmill',
  name: 'Treadmill Run',
  category: ExerciseCategory.CARDIO,
  type: ExerciseType.MACHINES,
};

describe('<ExerciseDetailPage />', () => {
  it('renders Description, Progress (strength kg), and Similar segment tabs', () => {
    setMockAuthUser({
      uid: 'user-1',
      email: 'test@example.com',
      emailVerified: true,
    });
    setMockCollection(Collections.EXERCISES, [strengthExercise, flyExercise], {
      getAllResult: [flyExercise],
    });
    setMockCollection(Collections.PROGRESS, [
      {
        id: 'p-1',
        userId: 'user-1',
        exerciseId: 'ex-bench',
        date: new Date('2026-03-01T10:00:00Z'),
        weight: 85,
      } as Progress,
    ]);

    cy.mount(ExerciseDetailPage, { route: '/exercises/ex-bench' });

    cy.contains('h1', 'Barbell Bench Press').should('be.visible');
    cy.contains('Classic chest compound movement.').should('be.visible');
    cy.contains('Pectoralis Major').should('be.visible');
    cy.contains('Lie flat on the bench').should('be.visible');

    // Progress tab
    cy.contains('ion-segment-button', 'Progress').click();
    cy.contains('Current Weight').should('be.visible');
    cy.contains('.current-weight h2', '85 kg').should('be.visible');

    // Similar tab
    cy.contains('ion-segment-button', 'Similar').click();
    cy.contains('Chest Fly Machine').should('be.visible');
  });

  it('renders Best Time in min for cardio exercises', () => {
    setMockAuthUser({
      uid: 'user-1',
      email: 'test@example.com',
      emailVerified: true,
    });
    setMockCollection(Collections.EXERCISES, [cardioExercise]);
    setMockCollection(Collections.PROGRESS, [
      {
        id: 'p-cardio',
        userId: 'user-1',
        exerciseId: 'ex-run',
        date: new Date('2026-03-01T10:00:00Z'),
        weight: 30,
      } as Progress,
    ]);

    cy.mount(ExerciseDetailPage, { route: '/exercises/ex-run' });
    cy.contains('ion-segment-button', 'Progress').click();
    cy.contains('Best Time').should('be.visible');
    cy.contains('.current-weight h2', '30 min').should('be.visible');
  });

  it('renders empty progress state when no records exist', () => {
    setMockAuthUser({
      uid: 'user-1',
      email: 'test@example.com',
      emailVerified: true,
    });
    setMockCollection(Collections.EXERCISES, [cardioExercise]);
    setMockCollection(Collections.PROGRESS, []);

    cy.mount(ExerciseDetailPage, { route: '/exercises/ex-run' });
    cy.contains('ion-segment-button', 'Progress').click();
    cy.contains('No Progress Yet').should('be.visible');
  });

  it('renders not-found state when exercise does not exist', () => {
    setMockCollection(Collections.EXERCISES, []);

    cy.mount(ExerciseDetailPage, { route: '/exercises/non-existent' });

    cy.contains('Exercise not found').should('be.visible');
    cy.contains('ion-button', 'Go Back').should('be.visible');
  });
});
