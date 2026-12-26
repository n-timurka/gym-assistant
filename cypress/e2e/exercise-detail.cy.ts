import { exercises } from '../../data/exercises';

describe('ExerciseDetailPage User Journey', () => {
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

    const bench = exercises.find((e) => e.extId === '1')!;
    const squat = exercises.find((e) => e.extId === '2')!;
    const similarBench = exercises.find((e) => e.extId === '10')!;
    const treadmill = exercises.find((e) => e.extId === '35')!;

    cy.task('firestore:seedBatch', [
      { path: `exercises/${bench.extId}`, data: { ...bench, id: bench.extId } },
      { path: `exercises/${squat.extId}`, data: { ...squat, id: squat.extId } },
      { path: `exercises/${similarBench.extId}`, data: { ...similarBench, id: similarBench.extId } },
      { path: `exercises/${treadmill.extId}`, data: { ...treadmill, id: treadmill.extId } },
      {
        path: 'progress/prog-bench-1',
        data: {
          userId: testUserId,
          exerciseId: '1',
          date: '2026-03-01T10:00:00.000Z',
          weight: 75,
        },
      },
      {
        path: 'progress/prog-bench-2',
        data: {
          userId: testUserId,
          exerciseId: '1',
          date: '2026-04-01T10:00:00.000Z',
          weight: 85,
        },
      },
      {
        path: 'progress/prog-cardio-1',
        data: {
          userId: testUserId,
          exerciseId: '35',
          date: '2026-04-01T10:00:00.000Z',
          weight: 30,
        },
      },
    ]);
  });

  it('displays Description, strength Progress, and Similar tabs and navigates to a similar exercise', () => {
    cy.visit('/exercises/1');

    cy.contains('h1', 'Barbell Bench Press').should('be.visible');
    cy.get('.badges').should('contain', 'Chest').and('contain', 'Free weights');

    // Description tab
    cy.contains('Description').should('be.visible');
    cy.contains('Chest (Pectoralis Major)').should('be.visible');
    cy.contains('Triceps').should('be.visible');
    cy.get('.how-to-list li').should('have.length.at.least', 1);

    // Progress tab (strength kg)
    cy.contains('ion-segment-button', 'Progress').click();
    cy.contains('Current Weight').should('be.visible');
    cy.contains('.current-weight h2', '85 kg').should('be.visible');
    cy.contains('Progress History').should('be.visible');

    // Similar tab & click navigation
    cy.contains('ion-segment-button', 'Similar').click();
    cy.get('ion-list ion-item').first().should('be.visible').click();
    cy.url().should('include', '/exercises/10');
  });

  it('displays empty progress state and cardio Best Time (min)', () => {
    // Empty progress state on Barbell Squat
    cy.visit('/exercises/2');
    cy.contains('ion-segment-button', 'Progress').click();
    cy.contains('No Progress Yet').should('be.visible');

    // Cardio Best Time on Treadmill
    cy.visit('/exercises/35');
    cy.contains('ion-segment-button', 'Progress').click();
    cy.contains('Best Time').should('be.visible');
    cy.contains('.current-weight h2', '30 min').should('be.visible');
  });

  it('supports back button navigation and shows Exercise not found for missing ID', () => {
    cy.visit('/tabs/exercises');
    cy.contains('ion-item', 'Barbell Bench Press').click();
    cy.url().should('include', '/exercises/1');
    cy.get('ion-back-button').should('be.visible').click();
    cy.url().should('include', '/tabs/exercises');

    cy.visit('/exercises/non-existent-exercise');
    cy.contains('Exercise not found').should('be.visible');
    cy.contains('ion-button', 'Go Back').should('be.visible');
  });
});
