import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import ExerciseListItem from '@/components/ExerciseListItem.vue';
import { ExerciseCategory, ExerciseType, type Exercise } from '@/types/firebase.types';

const mockPush = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

const stubs = {
  IonItem: {
    props: ['button', 'detail'],
    template: '<div class="ion-item" @click="$emit(\'click\', $event)"><slot /></div>',
  },
  IonThumbnail: { template: '<div class="ion-thumbnail"><slot /></div>' },
  IonLabel: { template: '<div class="ion-label"><slot /></div>' },
  ExerciseImage: {
    props: ['size', 'exerciseId'],
    template: '<div class="exercise-image-stub" :data-id="exerciseId" />',
  },
  ExerciseCategoryLabel: {
    props: ['category', 'size'],
    template: '<span class="category-label-stub">{{ category }}</span>',
  },
  ExerciseTypeLabel: {
    props: ['type', 'size'],
    template: '<span class="type-label-stub">{{ type }}</span>',
  },
};

const sampleExercise: Exercise = {
  id: 'ex-bench',
  extId: 'bench-press',
  name: 'Barbell Bench Press',
  category: ExerciseCategory.CHEST,
  type: ExerciseType.FREE_WEIGHTS,
};

describe('ExerciseListItem.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('navigates to exercise detail when isLink is true (default)', async () => {
    const wrapper = mount(ExerciseListItem, {
      props: { exercise: sampleExercise },
      global: { stubs },
    });

    expect(wrapper.find('h2').text()).toBe('Barbell Bench Press');
    expect(wrapper.find('.category-label-stub').text()).toBe(ExerciseCategory.CHEST);
    expect(wrapper.find('.type-label-stub').text()).toBe(ExerciseType.FREE_WEIGHTS);

    await wrapper.find('.ion-item').trigger('click');
    expect(mockPush).toHaveBeenCalledWith('/exercises/ex-bench');
  });

  it('does not navigate when isLink is false', async () => {
    const wrapper = mount(ExerciseListItem, {
      props: { exercise: sampleExercise, isLink: false },
      global: { stubs },
    });

    await wrapper.find('.ion-item').trigger('click');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('hides ExerciseCategoryLabel when displayCategory is false', () => {
    const wrapper = mount(ExerciseListItem, {
      props: { exercise: sampleExercise, displayCategory: false },
      global: { stubs },
    });

    expect(wrapper.find('.category-label-stub').exists()).toBe(false);
    expect(wrapper.find('.type-label-stub').exists()).toBe(true);
  });
});
