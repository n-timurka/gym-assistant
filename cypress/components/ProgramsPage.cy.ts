import ProgramsPage from '@/views/ProgramsPage.vue';
import { setMockAuthUser, setMockCollection } from '../support/componentMocks';
import { Collections, type Program } from '@/types/firebase.types';

const samplePrograms: Program[] = [
  {
    id: 'prog-1',
    userId: 'user-1',
    name: 'Push Pull Legs',
    description: '6-day hypertrophy split',
    workoutsPerWeek: 6,
    difficultyLevel: 'Intermediate',
    isActive: true,
    workouts: [
      { id: 'w-1', name: 'Push', exercises: [] },
      { id: 'w-2', name: 'Pull', exercises: [] },
    ],
  },
  {
    id: 'prog-2',
    userId: 'user-1',
    name: 'Beginner Full Body',
    workoutsPerWeek: 3,
    difficultyLevel: 'Beginner',
    isActive: false,
    workouts: [],
  },
];

describe('<ProgramsPage />', () => {
  it('renders empty state when user has no programs', () => {
    setMockAuthUser({ uid: 'user-1', email: 'test@example.com', emailVerified: true });
    setMockCollection(Collections.PROGRAMS, []);

    cy.mount(ProgramsPage);

    cy.contains('ion-title', 'Programs').should('be.visible');
    cy.contains('No programs yet').should('be.visible');
    cy.contains('ion-button', 'Create Program').should('be.visible');
    cy.get('ion-fab-button').should('be.visible');
  });

  it('renders program cards with Active/Inactive badge, difficulty, workout count, and FAB', () => {
    setMockAuthUser({ uid: 'user-1', email: 'test@example.com', emailVerified: true });
    setMockCollection(Collections.PROGRAMS, samplePrograms);

    cy.mount(ProgramsPage);

    cy.contains('ion-card-title', 'Push Pull Legs').should('be.visible');
    cy.contains('ion-badge', 'Active').should('be.visible');
    cy.contains('Intermediate').should('be.visible');
    cy.contains('ion-chip', 'Workouts: 2').should('be.visible');

    cy.contains('ion-card-title', 'Beginner Full Body').should('be.visible');
    cy.contains('ion-badge', 'Inactive').should('be.visible');
    cy.contains('Beginner').should('be.visible');
    cy.contains('ion-chip', 'Workouts: 0').should('be.visible');

    cy.get('ion-fab-button').should('be.visible');
  });
});
