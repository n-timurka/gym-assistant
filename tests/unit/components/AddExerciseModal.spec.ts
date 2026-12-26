import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import AddExerciseModal from '@/components/workout/AddExerciseModal.vue';
import { useOptionalWorkoutDetail } from '@/composables/useWorkoutDetail';
import { ExerciseCategory, ExerciseType, type Exercise } from '@/types/firebase.types';

vi.mock('@/composables/useWorkoutDetail', () => ({
  useOptionalWorkoutDetail: vi.fn(),
}));

const sampleExercises: Exercise[] = [
  {
    id: 'ex-chest-1',
    name: 'Bench Press',
    category: ExerciseCategory.CHEST,
    type: ExerciseType.FREE_WEIGHTS,
  },
  {
    id: 'ex-chest-2',
    name: 'Chest Fly',
    category: ExerciseCategory.CHEST,
    type: ExerciseType.MACHINES,
  },
  {
    id: 'ex-back-1',
    name: 'Lat Pulldown',
    category: ExerciseCategory.BACK,
    type: ExerciseType.CABLE_MACHINE,
  },
];

const stubs = {
  IonModal: {
    props: ['isOpen'],
    emits: ['did-dismiss'],
    template: '<div v-if="isOpen" class="ion-modal"><slot /></div>',
  },
  IonHeader: { template: '<div class="ion-header"><slot /></div>' },
  IonToolbar: { template: '<div class="ion-toolbar"><slot /></div>' },
  IonTitle: { template: '<h1 class="ion-title"><slot /></h1>' },
  IonButtons: { template: '<div class="ion-buttons"><slot /></div>' },
  IonButton: {
    emits: ['click'],
    template: '<button class="ion-button" @click="$emit(\'click\', $event)"><slot /></button>',
  },
  IonChip: {
    props: ['outline'],
    emits: ['click'],
    template: '<button class="ion-chip" :data-outline="String(outline)" @click="$emit(\'click\')"><slot /></button>',
  },
  IonContent: { template: '<div class="ion-content"><slot /></div>' },
  IonSearchbar: {
    props: ['modelValue', 'placeholder'],
    template: '<input class="ion-searchbar" :value="modelValue" />',
  },
  IonList: { template: '<div class="ion-list"><slot /></div>' },
  IonListHeader: { template: '<div class="ion-list-header"><slot /></div>' },
  IonLabel: { template: '<span class="ion-label"><slot /></span>' },
  ExerciseListItem: {
    props: ['exercise', 'displayCategory', 'detailIcon', 'isLink', 'disabled'],
    emits: ['click'],
    template: `
      <button
        class="exercise-list-item"
        :disabled="disabled"
        :data-id="exercise.id"
        @click="!disabled && $emit('click')"
      >
        {{ exercise.name }}
      </button>
    `,
  },
};

describe('AddExerciseModal.vue', () => {
  const mockClosePicker = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses workout detail context when injected and supports Swap title + disabled items', async () => {
    vi.mocked(useOptionalWorkoutDetail).mockReturnValue({
      exercises: ref(sampleExercises),
      isPickerOpen: ref(true),
      isSwapping: ref(true),
      closePicker: mockClosePicker,
      isExerciseInWorkout: (id: string | number) => id === 'ex-chest-1',
    } as any);

    const wrapper = mount(AddExerciseModal, { global: { stubs } });

    expect(wrapper.find('.ion-title').text()).toBe('Swap Exercise');
    const items = wrapper.findAll('.exercise-list-item');
    expect(items).toHaveLength(2);
    expect(items[0].attributes('disabled')).toBeDefined();
    expect(items[1].attributes('disabled')).toBeUndefined();

    await items[1].trigger('click');
    expect(wrapper.emitted('add-exercise')).toEqual([['ex-chest-2']]);
    expect(mockClosePicker).toHaveBeenCalledTimes(1);
  });

  it('works with standalone props (no workout detail context), filters by category, and emits close', async () => {
    vi.mocked(useOptionalWorkoutDetail).mockReturnValue(null);

    const wrapper = mount(AddExerciseModal, {
      props: {
        isOpen: true,
        allExercises: sampleExercises,
        isExerciseInWorkout: (id: string | number) => id === 'ex-chest-2',
      },
      global: { stubs },
    });

    expect(wrapper.find('.ion-title').text()).toBe('Add Exercise');
    expect(wrapper.find('.ion-list-header').text()).toBe(ExerciseCategory.CHEST);
    expect(wrapper.findAll('.exercise-list-item').map((i) => i.text())).toEqual([
      'Bench Press',
      'Chest Fly',
    ]);

    const backChip = wrapper.findAll('.ion-chip').find((c) => c.text() === ExerciseCategory.BACK);
    await backChip!.trigger('click');

    expect(wrapper.find('.ion-list-header').text()).toBe(ExerciseCategory.BACK);
    expect(wrapper.findAll('.exercise-list-item').map((i) => i.text())).toEqual(['Lat Pulldown']);

    const closeBtn = wrapper.findAll('.ion-button').find((b) => b.text() === 'Close');
    await closeBtn!.trigger('click');
    expect(wrapper.emitted('close')).toHaveLength(1);
  });
});
