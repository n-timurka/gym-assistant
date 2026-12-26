import { WorkoutStatus } from '../../src/types/firebase.types';
import { exercises } from '../../data/exercises';

describe('WorkoutDetailPage - Planned Status Journey', () => {
  const TEST_WORKOUT_ID = 'test-planned-workout-001';
  const TEST_PROGRAM_ID = 'test-planned-program-001';
  let testUserId = 'test-mock-user-uid';
  const today = new Date();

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
      ...exercises.map((ex) => ({
        path: `exercises/${ex.extId}`,
        data: { ...ex, id: ex.extId },
      })),
      {
        path: `workouts/${TEST_WORKOUT_ID}`,
        data: {
          userId: testUserId,
          status: WorkoutStatus.PLANNED,
          date: today.toISOString(),
          createdAt: today.toISOString(),
          updatedAt: today.toISOString(),
          exercises: [],
        },
      },
      {
        path: `programs/${TEST_PROGRAM_ID}`,
        data: {
          userId: testUserId,
          name: 'Push Pull Template',
          workoutsPerWeek: 3,
          difficultyLevel: 'Beginner',
          isActive: true,
          workouts: [
            {
              id: 'pw-push',
              name: 'Push Day',
              exercises: [
                { exerciseId: '1', sets: 3, reps: 10, order: 0 },
              ],
            },
          ],
          createdAt: today.toISOString(),
          updatedAt: today.toISOString(),
        },
      },
    ]);
  });

  it('shows empty planned workout state with Add Exercise and Add Workout buttons', () => {
    cy.visit(`/workouts/${TEST_WORKOUT_ID}`);

    cy.contains('No exercises added yet.').should('be.visible');
    cy.contains('ion-button', 'Add Exercise').should('be.visible');
    cy.contains('ion-button', 'Add Workout').should('be.visible');
    cy.get('ion-footer ion-button[color="success"]')
      .should('be.visible')
      .and('contain', 'Start Training');
  });

  it('adds exercises via AddExerciseModal and loads template via AddWorkoutModal', () => {
    cy.visit(`/workouts/${TEST_WORKOUT_ID}`);

    // Load template via AddWorkoutModal
    cy.contains('ion-button', 'Add Workout').click();
    cy.get('ion-modal').contains('ion-title', 'Add Workout').should('be.visible');
    cy.get('ion-modal').contains('Push Pull Template').click();
    cy.get('ion-modal').contains('Workout 1').should('be.visible');
    cy.get('ion-modal').then(($modal) => {
      if ($modal.find('ion-item:contains("Add")').filter(':visible').length === 0) {
        cy.wrap($modal).contains('Workout 1').click();
      }
    });
    cy.get('ion-modal').contains('ion-item', 'Add').click();
    cy.get('ion-modal.show-modal').should('not.exist');

    cy.contains('Barbell Bench Press').should('be.visible');

    // Add a second exercise via FAB / AddExerciseModal
    cy.get('ion-fab-button').click();
    cy.get('ion-modal.show-modal').contains('ion-title', 'Add Exercise').should('be.visible');
    cy.get('ion-modal.show-modal').contains('ion-chip', 'Back').click();
    cy.get('ion-modal.show-modal').contains('ion-item', 'Deadlift').click();

    cy.contains('Deadlift').should('be.visible');
  });

  it('edits sets, deletes an exercise, clears the workout, and transitions to Ongoing on Start Training', () => {
    cy.visit(`/workouts/${TEST_WORKOUT_ID}`);

    // Add an exercise via AddExerciseModal
    cy.contains('ion-button', 'Add Exercise').click();
    cy.get('ion-modal').contains('ion-item', 'Barbell Bench Press').click();
    cy.contains('Barbell Bench Press').should('be.visible');

    // Expand accordion to edit sets
    cy.get('ion-accordion').first().find('[slot="header"]').click();
    cy.get('.set-row').should('have.length', 3);

    // Edit weight & reps on Set 1
    cy.get('.set-row').first().find('ion-input').first().find('input').clear();
    cy.get('.set-row').first().find('ion-input').first().find('input').type('70');
    cy.get('.set-row').first().find('ion-input').last().find('input').clear();
    cy.get('.set-row').first().find('ion-input').last().find('input').type('12');

    // Add Set & Delete Set
    cy.contains('ion-button', '+ Add Set').click();
    cy.get('.set-row').should('have.length', 4);
    cy.get('.set-row').last().find('ion-button[color="danger"]').click();
    cy.get('.set-row').should('have.length', 3);

    // Add another exercise, then delete one and clear the rest
    cy.get('ion-fab-button').click();
    cy.get('ion-modal').contains('ion-chip', 'Legs').click();
    cy.get('ion-modal').contains('ion-item', 'Barbell Squat').click();
    cy.contains('Barbell Squat').should('be.visible');

    // Delete first exercise
    cy.get('ion-accordion').first().contains('ion-button', 'Delete Exercise').click();
    cy.get('ion-alert .alert-button').contains('Delete').click();
    cy.contains('Barbell Bench Press').should('not.exist');
    cy.contains('Barbell Squat').should('be.visible');

    // Clear workout
    cy.contains('ion-button', 'Clear Workout').click();
    cy.get('ion-alert .alert-button').contains('Clear All').click();
    cy.contains('No exercises added yet.').should('be.visible');

    // Re-add exercise and Start Training -> Ongoing
    cy.contains('ion-button', 'Add Exercise').click();
    cy.get('ion-modal.show-modal').contains('ion-chip', 'Chest').click();
    cy.get('ion-modal.show-modal').contains('ion-item', 'Barbell Bench Press').click();
    cy.contains('ion-button', 'Start Training').click();

    cy.get('.workout-ongoing-view').should('be.visible');
    cy.get('ion-footer ion-button[color="danger"]')
      .should('be.visible')
      .and('contain', 'Stop Training');
  });
});
