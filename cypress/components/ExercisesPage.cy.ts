import ExercisesPage from '@/views/ExercisesPage.vue';
import { setMockCollection } from '../support/componentMocks';
import {
  Collections,
  ExerciseCategory,
  ExerciseType,
  type Exercise,
} from '@/types/firebase.types';

const sampleExercises: Exercise[] = [
  {
    id: 'ex-1',
    name: 'Barbell Bench Press',
    category: ExerciseCategory.CHEST,
    type: ExerciseType.FREE_WEIGHTS,
  },
  {
    id: 'ex-2',
    name: 'Chest Fly Machine',
    category: ExerciseCategory.CHEST,
    type: ExerciseType.MACHINES,
  },
  {
    id: 'ex-3',
    name: 'Lat Pulldown',
    category: ExerciseCategory.BACK,
    type: ExerciseType.CABLE_MACHINE,
  },
];

describe('<ExercisesPage />', () => {
  it('filters by search query, opens filter modal chips, updates badge, and shows empty states', () => {
    setMockCollection(Collections.EXERCISES, sampleExercises);

    cy.mount(ExercisesPage);

    cy.contains('ion-title', 'Exercises').should('be.visible');
    cy.get('.exercise-count').should('contain', 'Showing 3 exercises');

    // Search filter
    cy.get('ion-searchbar input').type('Bench');
    cy.get('.exercise-count').should('contain', 'Showing 1 exercise');
    cy.contains('Barbell Bench Press').should('be.visible');

    // Empty search state
    cy.get('ion-searchbar input').clear();
    cy.get('ion-searchbar input').type('Nonexistent');
    cy.contains('No exercises found').should('be.visible');
    cy.contains('No exercises match "Nonexistent"').should('be.visible');

    // Clear search and open Filter modal
    cy.get('ion-searchbar input').clear();
    cy.get('.search-filter-section ion-button').click();
    cy.get('ion-modal').should('be.visible');

    cy.get('ion-modal').contains('ion-chip', ExerciseCategory.CHEST).click();
    cy.get('ion-modal').contains('ion-chip', ExerciseType.MACHINES).click();
    cy.get('ion-modal').contains('ion-button', 'Apply Filters').click();
    cy.get('ion-modal').should('not.be.visible');

    cy.get('.search-filter-section ion-badge').should('contain', '2');
    cy.contains('Chest Fly Machine').should('be.visible');
    cy.get('.exercise-count').should('contain', 'Showing 1 exercise');
  });

  it('renders empty database state when no exercises exist', () => {
    setMockCollection(Collections.EXERCISES, []);

    cy.mount(ExercisesPage);

    cy.contains('No exercises found').should('be.visible');
    cy.contains('Click the download button to seed the exercises database').should('be.visible');
  });
});
