import { exercises } from '../../data/exercises';
import { ExerciseCategory, ExerciseType } from '../../src/types/firebase.types';

describe('Exercises List User Journey', () => {
  beforeEach(() => {
    cy.login();

    cy.task(
      'firestore:seedBatch',
      exercises.slice(0, 15).map((ex) => ({
        path: `exercises/${ex.extId}`,
        data: { ...ex, id: ex.extId },
      })),
    );
  });

  it('displays seeded exercises, searches by name, and shows empty search state', () => {
    cy.visit('/tabs/exercises');

    cy.contains('ion-title', 'Exercises').should('be.visible');
    cy.contains('Barbell Bench Press').should('be.visible');
    cy.get('.exercise-count').should('contain', 'Showing 15 exercises');

    // Search by name
    cy.get('ion-searchbar input').type('Bench', { scrollBehavior: 'center' });
    cy.contains('Barbell Bench Press').should('be.visible');
    cy.contains('Barbell Squat').should('not.exist');

    // Empty search state
    cy.get('ion-searchbar input').clear({ scrollBehavior: 'center' });
    cy.get('ion-searchbar input').type('DefinitelyMissingExerciseXYZ', { scrollBehavior: 'center' });
    cy.contains('No exercises found').should('be.visible');
    cy.contains('No exercises match "DefinitelyMissingExerciseXYZ"').should('be.visible');
  });

  it('filters by Category and Exercise Type, verifies badge count, clears filters, and navigates to detail', () => {
    cy.visit('/tabs/exercises');

    // Open Filter modal
    cy.get('.search-filter-section ion-button').click();
    cy.get('ion-modal').should('be.visible');

    // Filter by Chest and Free weights
    cy.get('ion-modal').contains('ion-chip', ExerciseCategory.CHEST).click();
    cy.get('ion-modal').contains('ion-chip', ExerciseType.FREE_WEIGHTS).click();
    cy.get('ion-modal').contains('ion-button', 'Apply Filters').click();
    cy.get('ion-modal').should('not.be.visible');

    // Badge shows 2 active filters
    cy.get('.search-filter-section ion-badge').should('contain', '2');
    cy.contains('Barbell Bench Press').should('be.visible');
    cy.contains('Barbell Squat').should('not.exist');

    // Clear filters
    cy.get('.search-filter-section ion-button').click();
    cy.get('ion-modal').contains('ion-button', 'Clear Filters').click();
    cy.get('ion-modal').contains('ion-button', 'Apply Filters').click();
    cy.get('.search-filter-section ion-badge').should('not.exist');
    cy.get('.exercise-count').should('contain', 'Showing 15 exercises');

    // Click exercise to navigate to /exercises/:id
    cy.contains('ion-item', 'Barbell Bench Press').click({ scrollBehavior: 'center' });
    cy.url().should('include', '/exercises/1');
    cy.contains('h1', 'Barbell Bench Press').should('be.visible');
  });
});
