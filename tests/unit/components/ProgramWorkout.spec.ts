import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import ProgramWorkout from '@/components/program/ProgramWorkout.vue';
import { ExerciseCategory, ExerciseType, type ProgramWorkoutExercise } from '@/types/firebase.types';

const stubs = {
  IonAccordion: {
    props: ['value'],
    template: '<div class="ion-accordion"><slot /></div>',
  },
  IonBadge: { template: '<span class="ion-badge"><slot /></span>' },
  IonButton: {
    props: ['fill', 'color', 'size'],
    emits: ['click'],
    template: '<button class="ion-button" @click="$emit(\'click\')"><slot /></button>',
  },
  IonIcon: { template: '<i class="ion-icon" />' },
  IonItem: { template: '<div class="ion-item"><slot /></div>' },
  IonItemOption: {
    props: ['color'],
    emits: ['click'],
    template: '<button class="ion-item-option" @click="$emit(\'click\')"><slot /></button>',
  },
  IonItemOptions: { template: '<div class="ion-item-options"><slot /></div>' },
  IonItemSliding: { template: '<div class="ion-item-sliding"><slot /></div>' },
  IonLabel: { template: '<span class="ion-label"><slot /></span>' },
  IonList: { template: '<div class="ion-list"><slot /></div>' },
  IonListHeader: { template: '<div class="ion-list-header"><slot /></div>' },
  IonNote: { template: '<span class="ion-note"><slot /></span>' },
  ExerciseCategoryLabel: {
    props: ['category', 'size'],
    template: '<span class="category-label">{{ category }}</span>',
  },
};

function makeProgramExercise(id: string, name: string): ProgramWorkoutExercise {
  return {
    exerciseId: id,
    sets: 3,
    reps: 10,
    exercise: {
      id,
      name,
      category: ExerciseCategory.CHEST,
      type: ExerciseType.FREE_WEIGHTS,
    },
  };
}

describe('ProgramWorkout.vue', () => {
  it('renders header count and empty state note when exercises is empty', () => {
    const wrapper = mount(ProgramWorkout, {
      props: { exercises: [], index: 0 },
      global: { stubs },
    });

    expect(wrapper.find('.ion-badge').text()).toBe('0');
    expect(wrapper.text()).toContain('Workout 1');
    expect(wrapper.text()).toContain('No exercises in this workout...');
  });

  it('renders exercises and emits add-exercise, delete-exercise, and delete-workout', async () => {
    const exercises = [
      makeProgramExercise('ex-1', 'Bench Press'),
      makeProgramExercise('ex-2', 'Chest Fly'),
    ];

    const wrapper = mount(ProgramWorkout, {
      props: { exercises, index: 1 },
      global: { stubs },
    });

    expect(wrapper.find('.ion-badge').text()).toBe('2');
    expect(wrapper.text()).toContain('Workout 2');
    expect(wrapper.text()).toContain('Bench Press');
    expect(wrapper.text()).toContain('Chest Fly');

    const addBtn = wrapper.findAll('.ion-button').find((b) => b.text().includes('Add'))!;
    await addBtn.trigger('click');
    expect(wrapper.emitted('add-exercise')).toEqual([[1]]);

    const deleteOption = wrapper.findAll('.ion-item-option')[1];
    await deleteOption.trigger('click');
    expect(wrapper.emitted('delete-exercise')).toEqual([[1, 1]]);

    const deleteWorkoutBtn = wrapper.findAll('.ion-button').find((b) => b.text().includes('Delete'))!;
    await deleteWorkoutBtn.trigger('click');
    expect(wrapper.emitted('delete-workout')).toEqual([[1]]);
  });
});
