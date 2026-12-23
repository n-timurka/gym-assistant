import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { ref, nextTick } from 'vue';
import WorkoutPlannedView from '@/components/workout/WorkoutPlannedView.vue';
import { ExerciseCategory, ExerciseType, type WorkoutExercise } from '@/types/firebase.types';

const mockWorkoutExercises = ref<WorkoutExercise[]>([]);
const mockReorderExercises = vi.fn();
const mockSaveWorkoutDebounced = vi.fn();
const mockClearWorkout = vi.fn();
const mockDeleteExercise = vi.fn();
const mockOpenAddModal = vi.fn();
const mockAddExercise = vi.fn();
const mockAddExercises = vi.fn();
const mockAddSet = vi.fn();
const mockRemoveSet = vi.fn();

vi.mock('@/composables/useWorkoutDetail', () => ({
  useWorkoutDetail: () => ({
    workoutExercises: mockWorkoutExercises,
    reorderExercises: mockReorderExercises,
    saveWorkoutDebounced: mockSaveWorkoutDebounced,
    clearWorkout: mockClearWorkout,
    deleteExercise: mockDeleteExercise,
    openAddModal: mockOpenAddModal,
    addExercise: mockAddExercise,
    addExercises: mockAddExercises,
    addSet: mockAddSet,
    removeSet: mockRemoveSet,
  }),
}));

const stubs = {
  IonReorderGroup: {
    props: ['disabled'],
    emits: ['ion-item-reorder'],
    template: '<div class="ion-reorder-group"><slot /></div>',
  },
  IonFooter: { template: '<div class="ion-footer"><slot /></div>' },
  IonAccordionGroup: { template: '<div class="ion-accordion-group"><slot /></div>' },
  IonAccordion: {
    props: ['value'],
    template: '<div class="ion-accordion"><slot /></div>',
  },
  IonItem: { template: '<div class="ion-item"><slot /></div>' },
  IonLabel: { template: '<span class="ion-label"><slot /></span>' },
  IonReorder: { template: '<span class="ion-reorder" />' },
  IonButton: {
    emits: ['click'],
    template: '<button class="ion-button" @click="$emit(\'click\', $event)"><slot /></button>',
  },
  ExerciseCategoryLabel: {
    props: ['category', 'size'],
    template: '<span class="category-label">{{ category }}</span>',
  },
  WorkoutExerciseCard: {
    props: ['exercise'],
    emits: ['add-set', 'remove-set', 'update-set'],
    template: '<div class="workout-exercise-card-stub" />',
  },
  AddWorkoutModal: {
    props: ['modelValue'],
    emits: ['update:modelValue', 'select-workout'],
    template: '<div class="add-workout-modal-stub" :data-open="String(!!modelValue)" />',
  },
  AddExerciseModal: {
    emits: ['add-exercise'],
    template: '<div class="add-exercise-modal-stub" />',
  },
};

function makeWorkoutExercise(id: string, name: string): WorkoutExercise {
  return {
    exerciseId: id,
    order: 0,
    sets: [{ weight: 50, reps: 10, isCompleted: false }],
    exercise: {
      id,
      name,
      category: ExerciseCategory.CHEST,
      type: ExerciseType.FREE_WEIGHTS,
    },
  };
}

describe('WorkoutPlannedView.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockWorkoutExercises.value = [];
  });

  it('renders empty state and triggers openAddModal / AddWorkoutModal', async () => {
    const wrapper = mount(WorkoutPlannedView, { global: { stubs } });

    expect(wrapper.text()).toContain('No exercises added yet.');

    const addExerciseBtn = wrapper.findAll('button').find((b) => b.text().includes('Add Exercise'));
    await addExerciseBtn!.trigger('click');
    expect(mockOpenAddModal).toHaveBeenCalledTimes(1);

    const addWorkoutBtn = wrapper.findAll('button').find((b) => b.text().includes('Add Workout'));
    await addWorkoutBtn!.trigger('click');
    expect(wrapper.find('.add-workout-modal-stub').attributes('data-open')).toBe('true');
  });

  it('renders exercise accordions and wires set, delete, reorder, and clear actions', async () => {
    mockWorkoutExercises.value = [
      makeWorkoutExercise('ex-1', 'Barbell Bench Press'),
      makeWorkoutExercise('ex-2', 'Incline Dumbbell Press'),
    ];

    const wrapper = mount(WorkoutPlannedView, { global: { stubs } });

    expect(wrapper.text()).toContain('Barbell Bench Press');
    expect(wrapper.text()).toContain('Incline Dumbbell Press');

    const cards = wrapper.findAllComponents(stubs.WorkoutExerciseCard);
    expect(cards).toHaveLength(2);

    cards[0].vm.$emit('add-set');
    expect(mockAddSet).toHaveBeenCalledWith(0);

    cards[1].vm.$emit('remove-set', 2);
    expect(mockRemoveSet).toHaveBeenCalledWith(1, 2);

    cards[0].vm.$emit('update-set');
    expect(mockSaveWorkoutDebounced).toHaveBeenCalledTimes(1);

    const reorderGroup = wrapper.findComponent(stubs.IonReorderGroup);
    const reorderEvent = { detail: { from: 0, to: 1, complete: vi.fn() } };
    reorderGroup.vm.$emit('ion-item-reorder', reorderEvent);
    expect(mockReorderExercises).toHaveBeenCalledWith(reorderEvent);

    const deleteBtns = wrapper.findAll('button').filter((b) => b.text().includes('Delete Exercise'));
    await deleteBtns[1].trigger('click');
    expect(mockDeleteExercise).toHaveBeenCalledWith(1);

    const clearBtn = wrapper.findAll('button').find((b) => b.text().includes('Clear Workout'));
    await clearBtn!.trigger('click');
    expect(mockClearWorkout).toHaveBeenCalledTimes(1);
  });

  it('forwards AddWorkoutModal select-workout and AddExerciseModal add-exercise', async () => {
    const wrapper = mount(WorkoutPlannedView, { global: { stubs } });

    const addWorkoutBtn = wrapper.findAll('button').find((b) => b.text().includes('Add Workout'));
    await addWorkoutBtn!.trigger('click');

    const addWorkoutModal = wrapper.findComponent(stubs.AddWorkoutModal);
    addWorkoutModal.vm.$emit('select-workout', ['ex-1', 'ex-2']);
    await nextTick();
    expect(mockAddExercises).toHaveBeenCalledWith(['ex-1', 'ex-2']);
    expect(wrapper.find('.add-workout-modal-stub').attributes('data-open')).toBe('false');

    const addExerciseModal = wrapper.findComponent(stubs.AddExerciseModal);
    addExerciseModal.vm.$emit('add-exercise', 'ex-3');
    expect(mockAddExercise).toHaveBeenCalledWith('ex-3');
  });
});
