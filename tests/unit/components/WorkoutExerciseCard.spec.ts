import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import WorkoutExerciseCard from '@/components/workout/WorkoutExerciseCard.vue';
import { ExerciseCategory, ExerciseType, type WorkoutExercise } from '@/types/firebase.types';

const stubs = {
  IonCard: { template: '<div class="ion-card"><slot /></div>' },
  IonCardContent: { template: '<div class="ion-card-content"><slot /></div>' },
  IonButton: {
    props: ['disabled', 'color', 'fill', 'size', 'expand'],
    emits: ['click'],
    template: '<button class="ion-button" :data-color="color" @click="$emit(\'click\', $event)"><slot /></button>',
  },
  IonIcon: { template: '<i class="ion-icon" />' },
  IonInput: {
    props: ['modelValue', 'type', 'placeholder'],
    emits: ['update:modelValue', 'ion-change'],
    template: `
      <input
        class="ion-input"
        :value="modelValue"
        @input="$emit('update:modelValue', Number($event.target.value)); $emit('ion-change')"
      />
    `,
  },
  IonCheckbox: {
    props: ['modelValue'],
    emits: ['update:modelValue', 'ion-change'],
    template: `
      <input
        type="checkbox"
        class="ion-checkbox"
        :checked="modelValue"
        @change="$emit('update:modelValue', $event.target.checked); $emit('ion-change')"
      />
    `,
  },
};

function makeStrengthExercise(allCompleted = false): WorkoutExercise {
  return {
    exerciseId: 'ex-1',
    sets: [
      { weight: 60, reps: 10, isCompleted: allCompleted },
      { weight: 65, reps: 8, isCompleted: allCompleted },
    ],
    exercise: {
      id: 'ex-1',
      name: 'Barbell Bench Press',
      category: ExerciseCategory.CHEST,
      type: ExerciseType.FREE_WEIGHTS,
    },
  };
}

function makeCardioExercise(): WorkoutExercise {
  return {
    exerciseId: 'ex-cardio',
    sets: [{ weight: 20, reps: 0, isCompleted: false }],
    exercise: {
      id: 'ex-cardio',
      name: 'Treadmill Run',
      category: ExerciseCategory.CARDIO,
      type: ExerciseType.MACHINES,
    },
  };
}

describe('WorkoutExerciseCard.vue', () => {
  it('renders strength columns (kg, Reps) and emits add-set and remove-set', async () => {
    const exercise = makeStrengthExercise();
    const wrapper = mount(WorkoutExerciseCard, {
      props: { exercise },
      global: { stubs },
    });

    expect(wrapper.find('.sets-header').text()).toContain('kg');
    expect(wrapper.find('.sets-header').text()).toContain('Reps');
    expect(wrapper.findAll('.set-row')).toHaveLength(2);

    const addBtn = wrapper.findAll('.ion-button').find((b) => b.text().includes('+ Add Set'));
    await addBtn!.trigger('click');
    expect(wrapper.emitted('add-set')).toEqual([[2]]);

    const removeBtn = wrapper.find('.ion-button[data-color="danger"]');
    await removeBtn.trigger('click');
    expect(wrapper.emitted('remove-set')).toEqual([[1, 1]]);
  });

  it('renders cardio columns (Time (min)) without Reps or Add/Remove set buttons', () => {
    const exercise = makeCardioExercise();
    const wrapper = mount(WorkoutExerciseCard, {
      props: { exercise },
      global: { stubs },
    });

    expect(wrapper.find('.sets-header').classes()).toContain('cardio-header');
    expect(wrapper.find('.sets-header').text()).toContain('Time (min)');
    expect(wrapper.find('.sets-header').text()).not.toContain('Reps');
    expect(wrapper.findAll('.ion-input')).toHaveLength(1);
    expect(wrapper.findAll('.ion-button')).toHaveLength(0);
  });

  it('emits update-set on input change and timer-requested when set is checked', async () => {
    const exercise = makeStrengthExercise(false);
    exercise.sets[0].isCompleted = true;

    const wrapper = mount(WorkoutExerciseCard, {
      props: { exercise },
      global: { stubs },
    });

    const firstWeightInput = wrapper.findAll('.ion-input')[0];
    await firstWeightInput.setValue('80');
    expect(wrapper.emitted('update-set')).toEqual([[false]]);

    // Checking the second (last) checkbox completes all sets
    const checkboxes = wrapper.findAll('.ion-checkbox');
    await checkboxes[1].setValue(true);

    expect(wrapper.emitted('update-set')).toEqual([[false], [true]]);
    expect(wrapper.emitted('timer-requested')).toHaveLength(1);

    // Unchecking does not emit timer-requested
    await checkboxes[1].setValue(false);
    expect(wrapper.emitted('timer-requested')).toHaveLength(1);
  });
});
