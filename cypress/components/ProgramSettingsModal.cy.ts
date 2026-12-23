import { modalController } from '@ionic/vue';
import ProgramSettingsModal from '@/components/ProgramSettingsModal.vue';
import type { Program } from '@/types/firebase.types';

describe('<ProgramSettingsModal />', () => {
  it('validates create form, supports workoutsPerWeek, difficulty select, and active toggle', () => {
    cy.stub(modalController, 'dismiss').resolves(true).as('dismiss');

    cy.mount(ProgramSettingsModal);

    cy.contains('ion-title', 'Create Program').should('be.visible');
    cy.contains('ion-button', 'Create').should('have.attr', 'disabled');

    cy.get('ion-input').first().find('input').type('Upper Lower');
    cy.contains('ion-button', 'Create').should('not.have.attr', 'disabled');

    cy.get('ion-input').eq(1).find('input').clear();
    cy.get('ion-input').eq(1).find('input').type('4');

    cy.get('ion-toggle').click();
    cy.contains('ion-button', 'Create').click();

    cy.get('@dismiss').should('have.been.calledWithMatch', {
      name: 'Upper Lower',
      workoutsPerWeek: 4,
      difficultyLevel: 'Beginner',
      isActive: true,
    }, 'confirm');
  });

  it('renders Edit Program labels and pre-fills values in edit mode', () => {
    cy.stub(modalController, 'dismiss').resolves(true).as('dismiss');

    const program: Program = {
      id: 'prog-1',
      userId: 'user-1',
      name: '5x5 Stronglifts',
      description: 'Compound lifts',
      workoutsPerWeek: 3,
      difficultyLevel: 'Intermediate',
      isActive: true,
      workouts: [],
    };

    cy.mount(ProgramSettingsModal, {
      props: { program },
    });

    cy.contains('ion-title', 'Edit Program').should('be.visible');
    cy.contains('ion-button', 'Update').should('be.visible').and('not.have.attr', 'disabled');
    cy.get('ion-input').first().find('input').should('have.value', '5x5 Stronglifts');

    cy.contains('ion-button', 'Cancel').click();
    cy.get('@dismiss').should('have.been.calledWith', null, 'cancel');
  });
});
