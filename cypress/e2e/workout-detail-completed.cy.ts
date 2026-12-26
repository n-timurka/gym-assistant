import { formatDate } from '../../src/helpers/date.helper';
import { WorkoutStatus } from '../../src/types/firebase.types';
import { exercises } from '../../data/exercises';

describe('WorkoutDetailPage - Completed Status Journey', () => {
  const TEST_WORKOUT_ID = 'test-completed-workout-001';
  let testUserId = 'test-mock-user-uid';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
  const startTime = new Date(today.getTime() - 45 * 60 * 1000).toISOString();
  const endTime = today.toISOString();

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
      ...exercises.slice(0, 3).map((ex) => ({
        path: `exercises/${ex.extId}`,
        data: { ...ex, id: ex.extId },
      })),
      {
        path: `workouts/${TEST_WORKOUT_ID}`,
        data: {
          userId: testUserId,
          status: WorkoutStatus.COMPLETED,
          date: today.toISOString(),
          startTime,
          endTime,
          createdAt: today.toISOString(),
          updatedAt: today.toISOString(),
          exercises: [
            {
              exerciseId: '1',
              order: 0,
              sets: [
                { weight: 80, reps: 10, isCompleted: true },
                { weight: 80, reps: 10, isCompleted: true },
              ],
            },
            {
              exerciseId: '2',
              order: 1,
              sets: [
                { weight: 100, reps: 8, isCompleted: true },
                { weight: 100, reps: 8, isCompleted: false },
              ],
            },
          ],
        },
      },
    ]);
  });

  it('views Completed workout from /tabs/workouts and verifies summary and item completion states', () => {
    cy.visit('/tabs/workouts');

    cy.contains('ion-card-title', formatDate(today)).should('be.visible');
    cy.contains('ion-badge', 'Completed').should('be.visible');
    cy.contains('ion-button', 'View Details').click();

    cy.url().should('include', `/workouts/${TEST_WORKOUT_ID}`);
    cy.contains('ion-card-title', 'Workout Summary').should('be.visible');
    cy.contains('ion-item', 'Time').should('contain', '45 min.');
    cy.contains('ion-item', 'Exercises').should('contain', '2');
    cy.contains('ion-item', 'Sets').should('contain', '3');

    // Full completion checkmark on Barbell Bench Press, none on Barbell Squat
    cy.get('.workout-completed-view').within(() => {
      cy.contains('ion-item', 'Barbell Bench Press').within(() => {
        cy.contains('.sets-summary', '2 / 2 sets').should('be.visible');
        cy.get('ion-icon.ion-color-success').should('exist');
      });

      cy.contains('ion-item', 'Barbell Squat').within(() => {
        cy.contains('.sets-summary', '1 / 2 sets').should('be.visible');
        cy.get('ion-icon.ion-color-success').should('not.exist');
      });
    });
  });

  it('persists completed view across reload and hides planned/ongoing footers and FAB', () => {
    cy.visit(`/workouts/${TEST_WORKOUT_ID}`);

    cy.contains('ion-card-title', 'Workout Summary').should('be.visible');
    cy.get('ion-fab-button').should('not.exist');
    cy.contains('ion-button', 'Start Training').should('not.exist');
    cy.contains('ion-button', 'Stop Training').should('not.exist');

    cy.reload();

    cy.contains('ion-card-title', 'Workout Summary').should('be.visible');
    cy.contains('ion-item', 'Time').should('contain', '45 min.');
    cy.get('ion-fab-button').should('not.exist');
  });
});
