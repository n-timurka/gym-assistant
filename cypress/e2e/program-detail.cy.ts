import { exercises } from '../../data/exercises';

describe('ProgramDetailPage User Journey', () => {
  const TEST_PROGRAM_ID = 'test-program-detail-001';
  let testUserId = 'test-mock-user-uid';

  before(() => {
    cy.env(['USER_PASSWORD']).then(({ USER_PASSWORD }) => {
      const email = Cypress.expose('USER_EMAIL') || 'e2e@example.com';
      const password = USER_PASSWORD || 'Passw0rd!123';
      cy.task<string>('auth:ensureUser', { email, password }).then((uid) => {
        if (uid) testUserId = uid;
      });
    });
  });

  beforeEach(() => {
    cy.login();

    cy.task('firestore:seedBatch', [
      ...exercises.slice(0, 5).map((ex) => ({
        path: `exercises/${ex.extId}`,
        data: { ...ex, id: ex.extId },
      })),
      {
        path: `programs/${TEST_PROGRAM_ID}`,
        data: {
          userId: testUserId,
          name: 'Hypertrophy Base',
          description: 'Progressive overload plan',
          workoutsPerWeek: 4,
          difficultyLevel: 'Intermediate',
          isActive: true,
          workouts: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      },
    ]);
  });

  it('displays metadata, adds workout & exercises, removes exercise, deletes workout, and handles missing program ID', () => {
    cy.visit(`/programs/${TEST_PROGRAM_ID}`);

    cy.contains('h1', 'Hypertrophy Base').should('be.visible');
    cy.contains('ion-badge', 'Active').should('be.visible');
    cy.contains('Intermediate').should('be.visible');
    cy.contains('No workouts yet').should('be.visible');

    // Add a workout
    cy.contains('ion-button', 'Add Workout').click();
    cy.contains('Workout 1').should('be.visible').click();
    cy.contains('No exercises in this workout...').should('be.visible');

    // Add exercise via AddExerciseModal
    cy.contains('ion-button', 'Add').click();
    cy.get('ion-modal').contains('ion-title', 'Add Exercise').should('be.visible');
    cy.get('ion-modal').contains('ion-item', 'Barbell Bench Press').click();
    cy.contains('Barbell Bench Press').should('be.visible');

    // Remove exercise via sliding option
    cy.get('ion-item-sliding ion-item-option[color="danger"]').click({ force: true });
    cy.contains('Barbell Bench Press').should('not.exist');
    cy.contains('No exercises in this workout...').should('be.visible');

    // Delete workout via confirmation alert
    cy.contains('ion-button', 'Delete').click();
    cy.get('ion-alert').should('be.visible');
    cy.get('ion-alert .alert-button').contains('Delete').click();
    cy.contains('No workouts yet').should('be.visible');

    // Missing program ID
    cy.visit('/programs/non-existent-program');
    cy.contains('Program not found...').should('be.visible');
  });
});
