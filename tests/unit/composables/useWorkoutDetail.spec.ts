import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ref } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import {
  Collections,
  ExerciseCategory,
  ExerciseType,
  WorkoutStatus,
  type Exercise,
  type Workout,
} from '@/types/firebase.types';
import {
  provideWorkoutDetail,
  useOptionalWorkoutDetail,
  useWorkoutDetail,
  type WorkoutDetailContext,
} from '@/composables/useWorkoutDetail';

const mockGetById = vi.fn();
const mockUpdate = vi.fn();
const mockSubscribeExercises = vi.fn();
const mockUnsubscribeExercises = vi.fn();
const mockExercises = ref<Exercise[]>([]);

const mockGetLatestWeight = vi.fn();
const mockSaveWorkoutProgress = vi.fn();

const mockStartTimer = vi.fn();
const mockIsTimerRunning = ref(false);

const mockConfirmEndTraining = vi.fn();
const mockConfirmDeleteExercise = vi.fn();
const mockConfirmClearWorkout = vi.fn();
const mockPickRestTime = vi.fn();

vi.mock('@/composables/useFirebase', () => ({
  useFirebase: (collectionName: Collections) => {
    if (collectionName === Collections.WORKOUTS) {
      return {
        getById: mockGetById,
        update: mockUpdate,
      };
    }
    return {
      documents: mockExercises,
      subscribe: mockSubscribeExercises,
    };
  },
}));

vi.mock('@/composables/useProgressRecords', () => ({
  useProgressRecords: () => ({
    getLatestWeight: mockGetLatestWeight,
    saveWorkoutProgress: mockSaveWorkoutProgress,
  }),
}));

vi.mock('@/composables/useRestTimer', () => ({
  useRestTimer: () => ({
    startTimer: mockStartTimer,
    isRunning: mockIsTimerRunning,
  }),
}));

vi.mock('@/services/workoutDialogs', () => ({
  confirmEndTraining: (...args: any[]) => mockConfirmEndTraining(...args),
  confirmDeleteExercise: () => mockConfirmDeleteExercise(),
  confirmClearWorkout: () => mockConfirmClearWorkout(),
  pickRestTime: () => mockPickRestTime(),
}));

const sampleExercises: Exercise[] = [
  {
    id: 'ex-1',
    name: 'Barbell Bench Press',
    category: ExerciseCategory.CHEST,
    type: ExerciseType.FREE_WEIGHTS,
  },
  {
    id: 'ex-2',
    name: 'Barbell Squat',
    category: ExerciseCategory.LEGS,
    type: ExerciseType.FREE_WEIGHTS,
  },
];

function makeWorkout(overrides: Partial<Workout> = {}): Workout {
  return {
    id: 'w-1',
    userId: 'user-1',
    date: new Date(2026, 4, 15, 12, 0, 0),
    status: WorkoutStatus.PLANNED,
    exercises: [
      {
        exerciseId: 'ex-1',
        order: 0,
        sets: [
          { weight: 60, reps: 10, isCompleted: false },
          { weight: 60, reps: 10, isCompleted: true },
        ],
      },
      {
        exerciseId: 'ex-2',
        order: 1,
        sets: [{ weight: 100, reps: 5, isCompleted: true }],
      },
    ],
    ...overrides,
  };
}

function mountWithContext(workoutId = 'w-1') {
  let ctx!: WorkoutDetailContext;
  const Child = {
    setup() {
      ctx = useWorkoutDetail();
      return {};
    },
    template: '<div />',
  };
  const Parent = {
    components: { Child },
    setup() {
      provideWorkoutDetail(workoutId);
      return {};
    },
    template: '<Child />',
  };
  const wrapper = mount(Parent);
  return { wrapper, ctx };
}

describe('useWorkoutDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    localStorage.clear();
    mockExercises.value = [...sampleExercises];
    mockSubscribeExercises.mockReturnValue(mockUnsubscribeExercises);
    mockUpdate.mockResolvedValue(true);
    mockGetLatestWeight.mockResolvedValue(50);
    mockSaveWorkoutProgress.mockResolvedValue(undefined);
    mockIsTimerRunning.value = false;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('throws when useWorkoutDetail is called without provider and useOptionalWorkoutDetail returns null', () => {
    let optionalVal: WorkoutDetailContext | null = undefined as unknown as null;
    const BadChild = {
      setup() {
        optionalVal = useOptionalWorkoutDetail();
        useWorkoutDetail();
        return {};
      },
      template: '<div />',
    };

    expect(() => mount(BadChild)).toThrow(
      'useWorkoutDetail() must be used under a component that called provideWorkoutDetail()'
    );
    expect(optionalVal).toBeNull();
  });

  it('loads planned workout on mount, hydrates exercises, and subscribes to exercises', async () => {
    mockGetById.mockResolvedValue(makeWorkout());

    const { ctx } = mountWithContext('w-1');
    expect(ctx.loading.value).toBe(true);

    await flushPromises();

    expect(mockGetById).toHaveBeenCalledWith('w-1');
    expect(ctx.loading.value).toBe(false);
    expect(ctx.workoutStatus.value).toBe(WorkoutStatus.PLANNED);
    expect(ctx.workoutExercises.value).toHaveLength(2);
    expect(ctx.workoutExercises.value[0].exercise?.name).toBe('Barbell Bench Press');
    expect(ctx.workoutExercises.value[1].exercise?.name).toBe('Barbell Squat');
    expect(ctx.workoutProgress.value).toBeCloseTo(2 / 3);
    expect(ctx.workoutSets.value).toBe(2);
    expect(mockSubscribeExercises).toHaveBeenCalledWith({
      orderBy: { field: 'name', direction: 'asc' },
    });
  });

  it('handles missing workout or load errors gracefully without subscribing', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockGetById.mockRejectedValue(new Error('Firestore down'));

    const { ctx } = mountWithContext('missing');
    await flushPromises();

    expect(ctx.loading.value).toBe(false);
    expect(ctx.workout.value).toBeNull();
    expect(ctx.workoutDateDisplay.value).toBe('Workout');
    expect(mockSubscribeExercises).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('startTraining sets status to Ongoing, sets startTime, and updates Firestore', async () => {
    vi.setSystemTime(new Date('2026-05-15T10:00:00.000Z'));
    mockGetById.mockResolvedValue(makeWorkout());

    const { ctx } = mountWithContext('w-1');
    await flushPromises();

    await ctx.startTraining();

    expect(ctx.workout.value?.status).toBe(WorkoutStatus.ONGOING);
    expect(ctx.workout.value?.startTime).toBe('2026-05-15T10:00:00.000Z');
    expect(mockUpdate).toHaveBeenCalledWith('w-1', {
      status: WorkoutStatus.ONGOING,
      startTime: '2026-05-15T10:00:00.000Z',
    });
  });

  it('reorderExercises moves exercise, calls complete(), and saves after debounce', async () => {
    mockGetById.mockResolvedValue(makeWorkout());
    const { ctx } = mountWithContext('w-1');
    await flushPromises();

    const complete = vi.fn();
    ctx.reorderExercises({
      detail: { from: 0, to: 1, complete },
    } as unknown as CustomEvent);

    expect(complete).toHaveBeenCalledTimes(1);
    expect(ctx.workout.value?.exercises.map((e) => e.exerciseId)).toEqual(['ex-2', 'ex-1']);
    expect(mockUpdate).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(mockUpdate).toHaveBeenCalledWith('w-1', {
      exercises: ctx.workout.value?.exercises,
    });
  });

  it('addSet and removeSet modify sets and trigger debounced save', async () => {
    mockGetById.mockResolvedValue(makeWorkout());
    const { ctx } = mountWithContext('w-1');
    await flushPromises();

    ctx.addSet(0);
    expect(ctx.workout.value?.exercises[0].sets).toHaveLength(3);
    expect(ctx.workout.value?.exercises[0].sets[2]).toEqual({
      weight: 60,
      reps: 10,
      isCompleted: false,
    });

    ctx.removeSet(0, 1);
    expect(ctx.workout.value?.exercises[0].sets).toHaveLength(2);

    vi.advanceTimersByTime(1000);
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });

  it('flushes pending debounced save and unsubscribes on unmount', async () => {
    mockGetById.mockResolvedValue(makeWorkout());
    const { wrapper, ctx } = mountWithContext('w-1');
    await flushPromises();

    ctx.addSet(0);
    expect(mockUpdate).not.toHaveBeenCalled();

    wrapper.unmount();
    expect(mockUnsubscribeExercises).toHaveBeenCalledTimes(1);
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });

  it('deleteExercise removes exercise only when confirmed', async () => {
    mockGetById.mockResolvedValue(makeWorkout());
    const { ctx } = mountWithContext('w-1');
    await flushPromises();

    mockConfirmDeleteExercise.mockResolvedValueOnce(false);
    await ctx.deleteExercise(0);
    expect(ctx.workout.value?.exercises).toHaveLength(2);
    expect(mockUpdate).not.toHaveBeenCalled();

    mockConfirmDeleteExercise.mockResolvedValueOnce(true);
    await ctx.deleteExercise(0);
    expect(ctx.workout.value?.exercises).toHaveLength(1);
    expect(ctx.workout.value?.exercises[0].exerciseId).toBe('ex-2');
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });

  it('clearWorkout removes all exercises only when confirmed', async () => {
    mockGetById.mockResolvedValue(makeWorkout());
    const { ctx } = mountWithContext('w-1');
    await flushPromises();

    mockConfirmClearWorkout.mockResolvedValueOnce(false);
    await ctx.clearWorkout();
    expect(ctx.workout.value?.exercises).toHaveLength(2);

    mockConfirmClearWorkout.mockResolvedValueOnce(true);
    await ctx.clearWorkout();
    expect(ctx.workout.value?.exercises).toEqual([]);
    expect(mockUpdate).toHaveBeenCalledWith('w-1', { exercises: [] });
  });

  it('requestRestTimer picks rest time and starts timer when not already running', async () => {
    mockGetById.mockResolvedValue(makeWorkout());
    const { ctx } = mountWithContext('w-1');
    await flushPromises();

    mockPickRestTime.mockResolvedValueOnce(90);
    await ctx.requestRestTimer();
    expect(mockStartTimer).toHaveBeenCalledWith(90);

    mockIsTimerRunning.value = true;
    await ctx.requestRestTimer();
    expect(mockPickRestTime).toHaveBeenCalledTimes(1);
  });

  describe('completed workout and endTraining', () => {
    it('computes workoutDuration and workoutSets for completed workout', async () => {
      mockGetById.mockResolvedValue(
        makeWorkout({
          status: WorkoutStatus.COMPLETED,
          startTime: '2026-05-15T10:00:00.000Z',
          endTime: '2026-05-15T10:45:00.000Z',
        })
      );

      const { ctx } = mountWithContext('w-1');
      await flushPromises();

      expect(ctx.workoutDuration.value).toBe(45);
      expect(ctx.workoutSets.value).toBe(2);
    });

    it('returns undefined workoutDuration when startTime or endTime is missing', async () => {
      mockGetById.mockResolvedValue(makeWorkout());
      const { ctx } = mountWithContext('w-1');
      await flushPromises();

      expect(ctx.workoutDuration.value).toBeUndefined();
    });

    it('endTraining cancels when user rejects confirmation', async () => {
      mockGetById.mockResolvedValue(makeWorkout({ status: WorkoutStatus.ONGOING }));
      mockConfirmEndTraining.mockResolvedValue(false);

      const { ctx } = mountWithContext('w-1');
      await flushPromises();

      await ctx.endTraining();

      expect(mockConfirmEndTraining).toHaveBeenCalledWith(true);
      expect(mockSaveWorkoutProgress).not.toHaveBeenCalled();
      expect(mockUpdate).not.toHaveBeenCalled();
      expect(ctx.workout.value?.status).toBe(WorkoutStatus.ONGOING);
    });

    it('endTraining saves progress, updates status and endTime, and resets CurrentExerciseIndex', async () => {
      vi.setSystemTime(new Date('2026-05-15T11:00:00.000Z'));
      localStorage.setItem('CurrentExerciseIndex', '3');
      mockGetById.mockResolvedValue(
        makeWorkout({
          status: WorkoutStatus.ONGOING,
          startTime: '2026-05-15T10:15:00.000Z',
        })
      );
      mockConfirmEndTraining.mockResolvedValue(true);

      const { ctx } = mountWithContext('w-1');
      await flushPromises();

      await ctx.endTraining();

      expect(mockSaveWorkoutProgress).toHaveBeenCalledWith(
        ctx.workout.value,
        sampleExercises
      );
      expect(mockUpdate).toHaveBeenCalledWith('w-1', {
        status: WorkoutStatus.COMPLETED,
        endTime: '2026-05-15T11:00:00.000Z',
      });
      expect(ctx.workout.value?.status).toBe(WorkoutStatus.COMPLETED);
      expect(localStorage.getItem('CurrentExerciseIndex')).toBe('0');
    });
  });
});
