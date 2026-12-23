import ExerciseCategoryLabel from '@/components/ExerciseCategoryLabel.vue';
import { ExerciseCategory } from '@/types/firebase.types';

describe('<ExerciseCategoryLabel />', () => {
  it('renders category text and muscle classes for categories', () => {
    Object.values(ExerciseCategory).forEach((category) => {
      cy.mount(ExerciseCategoryLabel, {
        props: { category },
      });

      const lower = category.toLowerCase();
      cy.get('ion-chip')
        .should('have.class', `bg-muscle-${lower}-light`)
        .and('have.class', `text-muscle-${lower}`)
        .and('contain.text', category);
    });
  });

  it('applies small size styles when size="sm" and default when size="md"', () => {
    cy.mount(ExerciseCategoryLabel, {
      props: {
        category: ExerciseCategory.CHEST,
        size: 'sm',
      },
    });

    cy.get('ion-chip')
      .should('have.attr', 'style')
      .and('include', 'min-height: 8px')
      .and('include', 'padding: 2px 12px');

    cy.mount(ExerciseCategoryLabel, {
      props: {
        category: ExerciseCategory.BACK,
        size: 'md',
      },
    });

    cy.get('ion-chip').should('contain.text', ExerciseCategory.BACK);
  });
});
