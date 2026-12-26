import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import AddWorkoutModal from '@/components/workout/AddWorkoutModal.vue';
import {
  Collections,
  ExerciseCategory,
  ExerciseType,
  type Exercise,
  type Program,
} from '@/types/firebase.types';

const mockPrograms = ref<Program[]>([]);
const mockExercises = ref<Exercise[]>([]);
const mockSubscribe = vi.fn();
const mockUnsubscribe = vi.fn();
const mockGetAll = vi.fn();

vi.mock('@/composables/useFirebase', () => ({
  useFirebase: (collectionName: Collections) => {
    if (collectionName === Collections.PROGRAMS) {
      return {
        documents: mockPrograms,
        subscribe: mockSubscribe,
      };
    }
    return {
      documents: mockExercises,
      getAll: mockGetAll,
    };
  },
}));

const stubs = {
  IonModal: {
    props: ['isOpen'],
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
  IonContent: { template: '<div class="ion-content"><slot /></div>' },
  IonAccordionGroup: {
    props: ['modelValue'],
    template: '<div class="ion-accordion-group" :data-model="modelValue"><slot /></div>',
  },
  IonAccordion: {
    props: ['value'],
    template: '<div class="ion-accordion"><slot /></div>',
  },
  IonList: { template: '<div class="ion-list"><slot /></div>' },
  IonItem: {
    props: ['button', 'color'],
    emits: ['click'],
    template: '<div class="ion-item" @click="$emit(\'click\', $event)"><slot /></div>',
  },
  IonLabel: { template: '<span class="ion-label"><slot /></span>' },
  IonBadge: { template: '<span class="ion-badge"><slot /></span>' },
  IonNote: { template: '<span class="ion-note"><slot /></span>' },
  ExerciseCategoryLabel: {
    props: ['category', 'size'],
    template: '<span class="category-label">{{ category }}</span>',
  },
};

describe('AddWorkoutModal.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrograms.value = [];
    mockExercises.value = [
      {
        id: 'ex-1',
        name: 'Bench Press',
        category: ExerciseCategory.CHEST,
        type: ExerciseType.FREE_WEIGHTS,
      },
      {
        id: 'ex-2',
        name: 'Barbell Row',
        category: ExerciseCategory.BACK,
        type: ExerciseType.FREE_WEIGHTS,
      },
    ];
    mockSubscribe.mockReturnValue(mockUnsubscribe);
    mockGetAll.mockResolvedValue(mockExercises.value);
  });

  it('subscribes to programs and fetches exercises on mount, and unsubscribes on unmount', async () => {
    const wrapper = mount(AddWorkoutModal, {
      props: { modelValue: true },
      global: { stubs },
    });
    await flushPromises();

    expect(mockSubscribe).toHaveBeenCalledWith(
      { orderBy: { field: 'name', direction: 'asc' } },
      expect.any(Function)
    );
    expect(mockGetAll).toHaveBeenCalledTimes(1);

    wrapper.unmount();
    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
  });

  it('renders hydrated program workouts and emits select-workout when Add is clicked', async () => {
    const wrapper = mount(AddWorkoutModal, {
      props: { modelValue: true },
      global: { stubs },
    });

    mockPrograms.value = [
      {
        id: 'prog-1',
        userId: 'user-1',
        name: 'Upper / Lower',
        workoutsPerWeek: 4,
        difficultyLevel: 'Intermediate',
        isActive: true,
        workouts: [
          {
            id: 'pw-1',
            name: 'Upper A',
            exercises: [
              { exerciseId: 'ex-1', sets: 3, reps: 10 },
              { exerciseId: 'ex-2', sets: 3, reps: 10 },
            ],
          },
        ],
      },
    ];
    await flushPromises();

    expect(wrapper.text()).toContain('Upper / Lower');
    expect(wrapper.text()).toContain('Workout 1');
    expect(wrapper.text()).toContain('Bench Press');
    expect(wrapper.text()).toContain('Barbell Row');

    const addItem = wrapper.findAll('.ion-item').find((el) => el.text().trim() === 'Add');
    expect(addItem).toBeDefined();
    await addItem!.trigger('click');

    expect(wrapper.emitted('select-workout')).toEqual([[['ex-1', 'ex-2']]]);
  });

  it('closes modal when Close button is clicked', async () => {
    const wrapper = mount(AddWorkoutModal, {
      props: { modelValue: true },
      global: { stubs },
    });

    const closeBtn = wrapper.findAll('button').find((b) => b.text().includes('Close'));
    await closeBtn!.trigger('click');

    expect(wrapper.emitted('update:modelValue')).toEqual([[false]]);
  });
});
