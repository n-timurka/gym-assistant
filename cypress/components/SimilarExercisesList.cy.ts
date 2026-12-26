import SimilarExercisesList from '@/components/SimilarExercisesList.vue';
import { setMockCollection } from '../support/componentMocks';
import {
  Collections,
  ExerciseCategory,
  ExerciseType,
  type Exercise,
} from '@/types/firebase.types';

const mainExercise: Exercise = {
  id: 'ex-main',
  name: 'Barbell Bench Press',
  category: ExerciseCategory.CHEST,
  type: ExerciseType.FREE_WEIGHTS,
  similar: ['ex-sim-1', 'ex-sim-2'],
};

const similarExercises: Exercise[] = [
  {
    id: 'ex-sim-1',
    name: 'Dumbbell Bench Press',
    category: ExerciseCategory.CHEST,
    type: ExerciseType.FREE_WEIGHTS,
  },
  {
    id: 'ex-sim-2',
    name: 'Chest Fly Machine',
    category: ExerciseCategory.CHEST,
    type: ExerciseType.MACHINES,
  },
];

describe('<SimilarExercisesList />', () => {
  it('shows loading spinner while fetching similar exercises', () => {
    setMockCollection(Collections.EXERCISES, [], {
      getAllResult: () => new Promise<Exercise[]>(() => {}),
    });

    cy.mount(SimilarExercisesList, {
      props: { exercise: mainExercise },
    });

    cy.get('ion-spinner').should('be.visible');
  });

  it('renders list of similar exercises', () => {
    setMockCollection(Collections.EXERCISES, [], {
      getAllResult: similarExercises,
    });

    cy.mount(SimilarExercisesList, {
      props: { exercise: mainExercise },
    });

    cy.contains('Dumbbell Bench Press').should('be.visible');
    cy.contains('Chest Fly Machine').should('be.visible');
  });

  it('renders empty state when exercise has no similar exercises', () => {
    cy.mount(SimilarExercisesList, {
      props: {
        exercise: { ...mainExercise, similar: [] },
      },
    });

    cy.contains('No similar exercises found.').should('be.visible');
  });
});
