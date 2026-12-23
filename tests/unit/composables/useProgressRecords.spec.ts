import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ref } from 'vue';
import { useProgressRecords } from '@/composables/useProgressRecords';
import {
  Collections,
  ExerciseCategory,
  ExerciseType,
  WorkoutStatus,
  type Exercise,
  type Progress,
  type Workout,
} from '@/types/firebase.types';

const mockCreate = vi.fn();
const mockGetAll = vi.fn();
const mockCurrentUser = ref<{ uid: string; email: string } | null>({
  uid: 'user-1',
  email: 'test@example.com',
});
const mockDoc = vi.fn((_db: unknown, col: string, id: string) => ({ path: `${col}/${id}` }));

vi.mock('firebase/firestore', () => ({
  doc: (dbArg: unknown, col: string, id: string) => mockDoc(dbArg, col, id),
}));

vi.mock('@/firebase.config', () => ({
  db: { name: 'mock-db' },
}));

vi.mock('@/composables/useAuth', () => ({
  useAuth: () => ({
    currentUser: mockCurrentUser,
  }),
}));

vi.mock('@/composables/useFirebase', () => ({
  useFirebase: () => ({
    create: mockCreate,
    getAll: mockGetAll,
  }),
}));

const strengthExercise: Exercise = {
  id: 'ex-bench',
  name: 'Barbell Bench Press',
  category: ExerciseCategory.CHEST,
  type: ExerciseType.FREE_WEIGHTS,
};

const cardioExercise: Exercise = {
  id: 'ex-run',
  name: 'Treadmill Run',
  category: ExerciseCategory.CARDIO,
  type: ExerciseType.MACHINES,
};

describe('useProgressRecords', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCurrentUser.value = { uid: 'user-1', email: 'test@example.com' };
  });

  describe('getLatestWeight', () => {
    it('returns 0 when no user is authenticated', async () => {
      mockCurrentUser.value = null;
      const { getLatestWeight } = useProgressRecords();

      const result = await getLatestWeight('ex-bench');

      expect(result).toBe(0);
      expect(mockGetAll).not.toHaveBeenCalled();
    });

    it('returns the weight from the most recent record (handling Date and ISO strings)', async () => {
      mockGetAll.mockResolvedValue([
        { id: 'p-1', date: '2026-01-01T10:00:00Z', weight: 60 },
        { id: 'p-2', date: new Date('2026-03-01T10:00:00Z'), weight: 85 },
        { id: 'p-3', date: '2026-02-01T10:00:00Z', weight: 75 },
      ] as Partial<Progress>[]);

      const { getLatestWeight } = useProgressRecords();
      const result = await getLatestWeight('ex-bench');

      expect(mockGetAll).toHaveBeenCalledWith({
        where: [
          { field: 'userId', operator: '==', value: 'user-1' },
          { field: 'exerciseId', operator: '==', value: 'ex-bench' },
        ],
      });
      expect(result).toBe(85);
    });

    it('returns 0 when no records exist', async () => {
      mockGetAll.mockResolvedValue([]);
      const { getLatestWeight } = useProgressRecords();

      expect(await getLatestWeight('ex-bench')).toBe(0);
    });

    it('returns 0 and logs error when getAll rejects', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockGetAll.mockRejectedValue(new Error('Network error'));
      const { getLatestWeight } = useProgressRecords();

      expect(await getLatestWeight('ex-bench')).toBe(0);
      expect(errorSpy).toHaveBeenCalled();
      errorSpy.mockRestore();
    });
  });

  describe('saveWorkoutProgress', () => {
    const workoutDate = new Date('2026-04-10T10:00:00Z');

    it('does nothing when no user is authenticated', async () => {
      mockCurrentUser.value = null;
      const { saveWorkoutProgress } = useProgressRecords();

      const workout: Workout = {
        id: 'w-1',
        userId: 'user-1',
        date: workoutDate,
        status: WorkoutStatus.COMPLETED,
        exercises: [
          { exerciseId: 'ex-bench', sets: [{ weight: 80, reps: 10, isCompleted: true }] },
        ],
      };

      await saveWorkoutProgress(workout, [strengthExercise]);
      expect(mockCreate).not.toHaveBeenCalled();
    });

    it('saves most common weight (breaking ties heavier) for strength exercises', async () => {
      mockCreate.mockResolvedValue('p-new');
      const { saveWorkoutProgress } = useProgressRecords();

      const workout: Workout = {
        id: 'w-1',
        userId: 'user-1',
        date: workoutDate,
        status: WorkoutStatus.COMPLETED,
        exercises: [
          {
            exerciseId: 'ex-bench',
            sets: [
              { weight: 80, reps: 10, isCompleted: true },
              { weight: 90, reps: 8, isCompleted: true },
              { weight: 90, reps: 8, isCompleted: true },
            ],
          },
        ],
      };

      await saveWorkoutProgress(workout, [strengthExercise]);

      expect(mockDoc).toHaveBeenCalledWith({ name: 'mock-db' }, Collections.EXERCISES, 'ex-bench');
      expect(mockCreate).toHaveBeenCalledWith({
        userId: 'user-1',
        exerciseId: 'ex-bench',
        exerciseRef: { path: `${Collections.EXERCISES}/ex-bench` },
        date: workoutDate,
        weight: 90,
      });
    });

    it('saves cardio progress only when max time improves over latest record', async () => {
      mockGetAll.mockResolvedValue([{ id: 'p-1', date: new Date('2026-04-01'), weight: 25 }]);
      mockCreate.mockResolvedValue('p-cardio');
      const { saveWorkoutProgress } = useProgressRecords();

      const improvedWorkout: Workout = {
        id: 'w-2',
        userId: 'user-1',
        date: workoutDate,
        status: WorkoutStatus.COMPLETED,
        exercises: [
          {
            exerciseId: 'ex-run',
            sets: [
              { weight: 20, reps: 0, isCompleted: true },
              { weight: 32, reps: 0, isCompleted: true },
            ],
          },
        ],
      };

      await saveWorkoutProgress(improvedWorkout, [cardioExercise]);

      expect(mockCreate).toHaveBeenCalledWith({
        userId: 'user-1',
        exerciseId: 'ex-run',
        exerciseRef: { path: `${Collections.EXERCISES}/ex-run` },
        date: workoutDate,
        weight: 32,
      });
    });

    it('skips saving cardio progress when time is not greater than latest record', async () => {
      mockGetAll.mockResolvedValue([{ id: 'p-1', date: new Date('2026-04-01'), weight: 30 }]);
      const { saveWorkoutProgress } = useProgressRecords();

      const nonImprovedWorkout: Workout = {
        id: 'w-3',
        userId: 'user-1',
        date: workoutDate,
        status: WorkoutStatus.COMPLETED,
        exercises: [
          {
            exerciseId: 'ex-run',
            sets: [{ weight: 30, reps: 0, isCompleted: true }],
          },
        ],
      };

      await saveWorkoutProgress(nonImprovedWorkout, [cardioExercise]);
      expect(mockCreate).not.toHaveBeenCalled();
    });

    it('continues processing remaining exercises when create fails for one exercise', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockCreate
        .mockRejectedValueOnce(new Error('Write failed'))
        .mockResolvedValueOnce('p-2');
      mockGetAll.mockResolvedValue([]);

      const { saveWorkoutProgress } = useProgressRecords();
      const workout: Workout = {
        id: 'w-4',
        userId: 'user-1',
        date: workoutDate,
        status: WorkoutStatus.COMPLETED,
        exercises: [
          { exerciseId: 'ex-bench', sets: [{ weight: 70, reps: 10, isCompleted: true }] },
          { exerciseId: 'ex-run', sets: [{ weight: 15, reps: 0, isCompleted: true }] },
        ],
      };

      await saveWorkoutProgress(workout, [strengthExercise, cardioExercise]);

      expect(mockCreate).toHaveBeenCalledTimes(2);
      expect(errorSpy).toHaveBeenCalled();
      errorSpy.mockRestore();
    });
  });
});
