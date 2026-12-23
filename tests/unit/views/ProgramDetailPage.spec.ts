import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import ProgramDetailPage from '@/views/ProgramDetailPage.vue';
import {
  Collections,
  ExerciseCategory,
  ExerciseType,
  type Exercise,
  type Program,
} from '@/types/firebase.types';

const mockProgram = ref<Program | null>(null);
const mockProgramLoading = ref(false);
const mockGetById = vi.fn();

const mockExercises = ref<Exercise[]>([]);
const mockSubscribeExercises = vi.fn();
const mockUnsubscribeExercises = vi.fn();

const mockUpdateProgram = vi.fn();
const mockAlertCreate = vi.fn();

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 'prog-1' } }),
}));

vi.mock('@/composables/useFirebase', () => ({
  useFirebase: (collectionName: Collections) => {
    if (collectionName === Collections.PROGRAMS) {
      return {
        document: mockProgram,
        getById: mockGetById,
        loading: mockProgramLoading,
      };
    }
    return {
      documents: mockExercises,
      subscribe: mockSubscribeExercises,
    };
  },
}));

vi.mock('@/services/programService', () => ({
  programService: {
    updateProgram: (...args: any[]) => mockUpdateProgram(...args),
  },
}));

vi.mock('@ionic/vue', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...(actual as Record<string, unknown>),
    alertController: { create: (...args: any[]) => mockAlertCreate(...args) },
  };
});

const stubs = {
  AppLayout: {
    props: ['title', 'loading', 'noPadding', 'backRoute'],
    template: '<div class="app-layout" :data-title="title"><slot /></div>',
  },
  IonBadge: { props: ['color'], template: '<span class="ion-badge"><slot /></span>' },
  IonButton: {
    props: ['size'],
    emits: ['click'],
    template: '<button class="ion-button" @click="$emit(\'click\')"><slot /></button>',
  },
  IonIcon: { template: '<i class="ion-icon" />' },
  IonAccordionGroup: { template: '<div class="ion-accordion-group"><slot /></div>' },
  EmptyState: {
    props: ['title', 'description', 'action'],
    template: '<div class="empty-state-stub"><button class="empty-action" @click="action?.onClick">{{ action?.label }}</button></div>',
  },
  ProgramWorkout: {
    props: ['exercises', 'index'],
    emits: ['delete-workout', 'add-exercise', 'delete-exercise'],
    template: '<div class="program-workout-stub" :data-index="index" />',
  },
  AddExerciseModal: {
    props: ['isOpen', 'allExercises', 'isExerciseInWorkout'],
    emits: ['add-exercise', 'close'],
    template: '<div class="add-exercise-modal-stub" :data-open="String(isOpen)" />',
  },
};

function makeProgram(workouts: Program['workouts'] = []): Program {
  return {
    id: 'prog-1',
    userId: 'user-1',
    name: 'Strength Program',
    description: 'Build strength',
    workoutsPerWeek: 3,
    difficultyLevel: 'Beginner',
    isActive: true,
    workouts,
  };
}

describe('ProgramDetailPage.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProgram.value = null;
    mockProgramLoading.value = false;
    mockExercises.value = [
      {
        id: 'ex-1',
        name: 'Barbell Squat',
        category: ExerciseCategory.LEGS,
        type: ExerciseType.FREE_WEIGHTS,
      },
    ];
    mockSubscribeExercises.mockReturnValue(mockUnsubscribeExercises);
    mockGetById.mockResolvedValue(null);
    mockUpdateProgram.mockResolvedValue(true);
  });

  it('renders not-found state when program is null and unsubscribes on unmount', async () => {
    const wrapper = mount(ProgramDetailPage, { global: { stubs } });
    await flushPromises();

    expect(mockGetById).toHaveBeenCalledWith('prog-1');
    expect(wrapper.text()).toContain('Program not found...');

    wrapper.unmount();
    expect(mockUnsubscribeExercises).toHaveBeenCalledTimes(1);
  });

  it('hydrates programWorkouts exercises and renders empty state when workouts is empty', async () => {
    mockProgram.value = makeProgram([]);
    const wrapper = mount(ProgramDetailPage, { global: { stubs } });
    await flushPromises();

    expect(wrapper.find('h1').text()).toBe('Strength Program');
    expect(wrapper.text()).toContain('Active');
    expect(wrapper.text()).toContain('Beginner');
    expect(wrapper.find('.empty-state-stub').exists()).toBe(true);
  });

  it('adds workout, adds/removes exercise, deletes workout via alert, and sanitizes saved workouts', async () => {
    mockProgram.value = makeProgram([
      {
        id: 'pw-1',
        name: '   ',
        exercises: [{ exerciseId: 'ex-1', sets: 0, reps: -5, order: 99 }],
      },
    ]);

    const wrapper = mount(ProgramDetailPage, { global: { stubs } });
    await flushPromises();

    const workoutStub = wrapper.findComponent(stubs.ProgramWorkout);
    expect(workoutStub.props('exercises')[0].exercise?.name).toBe('Barbell Squat');

    // Add Workout -> sanitizes existing workout name, sets, reps, order
    await wrapper.find('.ion-button').trigger('click');
    await flushPromises();

    expect(mockUpdateProgram).toHaveBeenCalledWith('prog-1', {
      workouts: expect.arrayContaining([
        expect.objectContaining({
          id: 'pw-1',
          name: 'Workout 1',
          exercises: [{ exerciseId: 'ex-1', sets: 1, reps: 1, order: 0 }],
        }),
        expect.objectContaining({
          name: 'Workout 2',
          exercises: [],
        }),
      ]),
    });

    // Open AddExerciseModal and add exercise to workout 1
    workoutStub.vm.$emit('add-exercise', 1);
    await flushPromises();
    expect(wrapper.find('.add-exercise-modal-stub').attributes('data-open')).toBe('true');

    wrapper.findComponent(stubs.AddExerciseModal).vm.$emit('add-exercise', 'ex-1');
    await flushPromises();

    expect(mockProgram.value!.workouts[1].exercises).toEqual([
      { exerciseId: 'ex-1', sets: 3, reps: 10, order: 0 },
    ]);
    expect(wrapper.find('.add-exercise-modal-stub').attributes('data-open')).toBe('false');

    // Remove exercise
    workoutStub.vm.$emit('delete-exercise', 0, 0);
    await flushPromises();
    expect(mockProgram.value!.workouts[0].exercises).toEqual([]);

    // Delete workout via confirmation alert
    mockAlertCreate.mockResolvedValue({ present: vi.fn() });
    workoutStub.vm.$emit('delete-workout', 1);
    await flushPromises();

    const [alertConfig] = mockAlertCreate.mock.calls[0];
    const deleteBtn = alertConfig.buttons.find((b: any) => b.text === 'Delete');
    await deleteBtn.handler();
    expect(mockProgram.value!.workouts).toHaveLength(1);
  });
});
