import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import WorkoutCompletedItem from '@/components/workout/WorkoutCompletedItem.vue';
import { ExerciseCategory, ExerciseType, type WorkoutExercise } from '@/types/firebase.types';

const stubs = {
  IonItem: { template: '<div class="ion-item"><slot /></div>' },
  IonThumbnail: { template: '<div class="ion-thumbnail"><slot /></div>' },
  IonLabel: { template: '<div class="ion-label"><slot /></div>' },
  IonIcon: {
    props: ['icon', 'color'],
    template: '<i class="ion-icon" :data-color="color" />',
  },
  ExerciseImage: {
    props: ['exerciseId', 'size'],
    template: '<div class="exercise-image-stub" :data-id="exerciseId" />',
  },
};

function makeExercise(completedCount: number, totalCount: number): WorkoutExercise {
  return {
    exerciseId: 'ex-1',
    sets: Array.from({ length: totalCount }, (_, i) => ({
      weight: 60,
      reps: 10,
      isCompleted: i < completedCount,
    })),
    exercise: {
      id: 'ex-1',
      extId: 'bench-press',
      name: 'Barbell Bench Press',
      category: ExerciseCategory.CHEST,
      type: ExerciseType.FREE_WEIGHTS,
    },
  };
}

describe('WorkoutCompletedItem.vue', () => {
  it('displays exercise details and completedSetsCount / total sets', () => {
    const wrapper = mount(WorkoutCompletedItem, {
      props: { exercise: makeExercise(2, 3) },
      global: { stubs },
    });

    expect(wrapper.text()).toContain('Barbell Bench Press');
    expect(wrapper.text()).toContain(ExerciseCategory.CHEST);
    expect(wrapper.find('.sets-summary').text()).toBe('2 / 3 sets');
    expect(wrapper.find('.exercise-image-stub').attributes('data-id')).toBe('bench-press');
  });

  it('shows checkmark icon only when all sets are completed', () => {
    const partialWrapper = mount(WorkoutCompletedItem, {
      props: { exercise: makeExercise(1, 3) },
      global: { stubs },
    });
    expect(partialWrapper.find('.ion-icon').exists()).toBe(false);

    const completeWrapper = mount(WorkoutCompletedItem, {
      props: { exercise: makeExercise(3, 3) },
      global: { stubs },
    });
    expect(completeWrapper.find('.ion-icon').exists()).toBe(true);
    expect(completeWrapper.find('.ion-icon').attributes('data-color')).toBe('success');
  });
});
