describe('ProgramsPage User Journey', () => {
  beforeEach(() => {
    cy.login();
  });

  it('handles empty state, creates, edits, navigates into, and deletes a program', () => {
    cy.visit('/tabs/programs');

    // Empty state
    cy.contains('ion-title', 'Programs').should('be.visible');
    cy.contains('No programs yet').should('be.visible');
    cy.contains('ion-button', 'Create Program').click();

    // Create Program via ProgramSettingsModal
    cy.get('ion-modal').should('be.visible').within(() => {
      cy.contains('ion-title', 'Create Program').should('be.visible');
      cy.get('ion-input').first().find('input').type('Upper Lower Split');
      cy.get('ion-textarea textarea').type('4-day strength split');
      cy.get('ion-input').eq(1).find('input').clear();
      cy.get('ion-input').eq(1).find('input').type('4');
      cy.get('ion-toggle').click();
      cy.contains('ion-button', 'Create').click();
    });
    cy.get('ion-modal').should('not.exist');

    // Verify created card
    cy.contains('ion-card-title', 'Upper Lower Split').should('be.visible');
    cy.contains('ion-badge', 'Active').should('be.visible');
    cy.contains('Beginner').should('be.visible');

    // Edit existing program
    cy.get('ion-card').first().find('ion-button').first().click();
    cy.get('ion-modal').should('be.visible').within(() => {
      cy.contains('ion-title', 'Edit Program').should('be.visible');
      cy.get('ion-input').first().find('input').clear();
      cy.get('ion-input').first().find('input').type('Upper Lower v2');
      cy.get('ion-select').click();
    });
    cy.get('ion-alert, ion-popover').contains('Intermediate').click();
    cy.get('ion-alert').then(($alert) => {
      if ($alert.length && $alert.find('.alert-button:contains("OK")').length) {
        cy.wrap($alert).contains('.alert-button', 'OK').click();
      }
    });
    cy.get('ion-modal').within(() => {
      cy.get('ion-toggle').click();
      cy.contains('ion-button', 'Update').click();
    });

    cy.contains('ion-card-title', 'Upper Lower v2').should('be.visible');
    cy.contains('ion-badge', 'Inactive').should('be.visible');
    cy.contains('Intermediate').should('be.visible');

    // Navigate into program detail page
    cy.contains('ion-card-title', 'Upper Lower v2').click();
    cy.url().should('include', '/programs/');
    cy.contains('h1', 'Upper Lower v2').should('be.visible');

    // Return and delete program
    cy.visit('/tabs/programs');
    cy.get('ion-card').first().find('ion-button[color="danger"]').click();
    cy.get('ion-alert').should('be.visible');
    cy.get('ion-alert .alert-button').contains('Delete').click();

    cy.contains('No programs yet').should('be.visible');
  });
});
