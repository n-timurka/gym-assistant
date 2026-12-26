import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import WorkoutDetailPage from '@/views/WorkoutDetailPage.vue';
import { WorkoutStatus, type Workout } from '@/types/firebase.types';

const mockLoading = ref(false);
const mockWorkout = ref<Workout | null>(null);
const mockWorkoutStatus = ref<WorkoutStatus>(WorkoutStatus.PLANNED);
const mockOpenAddModal = vi.fn();
const mockStartTraining = vi.fn();
const mockEndTraining = vi.fn();
const mockProvideWorkoutDetail = vi.fn((_id: string) => ({
  loading: mockLoading,
  workout: mockWorkout,
  workoutStatus: mockWorkoutStatus,
  openAddModal: mockOpenAddModal,
  startTraining: mockStartTraining,
  endTraining: mockEndTraining,
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 'w-123' } }),
}));

vi.mock('@/composables/useWorkoutDetail', () => ({
  provideWorkoutDetail: (id: string) => mockProvideWorkoutDetail(id),
}));

const stubs = {
  IonPage: { template: '<div class="ion-page"><slot /></div>' },
  IonContent: { template: '<div class="ion-content"><slot /></div>' },
  IonSpinner: { template: '<div class="ion-spinner">Loading...</div>' },
  IonFooter: { template: '<footer class="ion-footer"><slot /></footer>' },
  IonToolbar: { template: '<div class="ion-toolbar"><slot /></div>' },
  IonButton: {
    props: ['expand', 'color'],
    emits: ['click'],
    template: '<button class="ion-button" :data-color="color" @click="$emit(\'click\')"><slot /></button>',
  },
  IonFab: { template: '<div class="ion-fab"><slot /></div>' },
  IonFabButton: {
    emits: ['click'],
    template: '<button class="ion-fab-button" @click="$emit(\'click\')"><slot /></button>',
  },
  IonIcon: { template: '<i class="ion-icon" />' },
  WorkoutHeader: { template: '<div class="workout-header-stub" />' },
  WorkoutPlannedView: { template: '<div class="workout-planned-stub" />' },
  WorkoutOngoingView: { template: '<div class="workout-ongoing-stub" />' },
  WorkoutCompletedView: { template: '<div class="workout-completed-stub" />' },
};

function makeWorkout(status: WorkoutStatus): Workout {
  return {
    id: 'w-123',
    userId: 'user-1',
    date: new Date(),
    status,
    exercises: [],
  };
}

describe('WorkoutDetailPage.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLoading.value = false;
    mockWorkout.value = makeWorkout(WorkoutStatus.PLANNED);
    mockWorkoutStatus.value = WorkoutStatus.PLANNED;
  });

  it('calls provideWorkoutDetail with route param id and renders loading spinner', () => {
    mockLoading.value = true;
    const wrapper = mount(WorkoutDetailPage, { global: { stubs } });

    expect(mockProvideWorkoutDetail).toHaveBeenCalledWith('w-123');
    expect(wrapper.find('.ion-spinner').exists()).toBe(true);
  });

  it('renders No workout when workout is null and not loading', () => {
    mockWorkout.value = null;
    const wrapper = mount(WorkoutDetailPage, { global: { stubs } });

    expect(wrapper.text()).toContain('No workout');
  });

  it('renders planned branch with FAB and Start Training button', async () => {
    mockWorkout.value = makeWorkout(WorkoutStatus.PLANNED);
    mockWorkoutStatus.value = WorkoutStatus.PLANNED;

    const wrapper = mount(WorkoutDetailPage, { global: { stubs } });

    expect(wrapper.find('.workout-planned-stub').exists()).toBe(true);
    expect(wrapper.find('.ion-fab').exists()).toBe(true);

    await wrapper.find('.ion-fab-button').trigger('click');
    expect(mockOpenAddModal).toHaveBeenCalledTimes(1);

    const startBtn = wrapper.findAll('.ion-button').find((b) => b.text().includes('Start Training'));
    expect(startBtn).toBeDefined();
    await startBtn!.trigger('click');
    expect(mockStartTraining).toHaveBeenCalledTimes(1);
  });

  it('renders ongoing branch with Stop Training button and no FAB', async () => {
    mockWorkout.value = makeWorkout(WorkoutStatus.ONGOING);
    mockWorkoutStatus.value = WorkoutStatus.ONGOING;

    const wrapper = mount(WorkoutDetailPage, { global: { stubs } });

    expect(wrapper.find('.workout-ongoing-stub').exists()).toBe(true);
    expect(wrapper.find('.ion-fab').exists()).toBe(false);

    const stopBtn = wrapper.findAll('.ion-button').find((b) => b.text().includes('Stop Training'));
    expect(stopBtn).toBeDefined();
    await stopBtn!.trigger('click');
    expect(mockEndTraining).toHaveBeenCalledTimes(1);
  });

  it('renders completed branch without FAB or Start/Stop Training buttons', () => {
    mockWorkout.value = makeWorkout(WorkoutStatus.COMPLETED);
    mockWorkoutStatus.value = WorkoutStatus.COMPLETED;

    const wrapper = mount(WorkoutDetailPage, { global: { stubs } });

    expect(wrapper.find('.workout-completed-stub').exists()).toBe(true);
    expect(wrapper.find('.ion-fab').exists()).toBe(false);
    expect(wrapper.findAll('.ion-button')).toHaveLength(0);
  });
});
