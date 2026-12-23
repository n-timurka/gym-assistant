import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ref, type Ref } from 'vue';
import type { Mock } from 'vitest';
import { useExercisePicker } from '@/composables/useExercisePicker';
import { ExerciseCategory, ExerciseType, WorkoutStatus, type Exercise, type Workout } from '@/types/firebase.types';

function makeExercise(id: string, category: ExerciseCategory = ExerciseCategory.CHEST): Exercise {
  return {
    id,
    name: `Exercise ${id}`,
    category,
    type: ExerciseType.FREE_WEIGHTS,
  };
}

function makeWorkout(exerciseIds: string[] = []): Workout {
  return {
    id: 'w-1',
    userId: 'u-1',
    date: new Date(),
    status: WorkoutStatus.PLANNED,
    exercises: exerciseIds.map((eid, i) => ({
      exerciseId: eid,
      sets: [],
      order: i,
    })),
  };
}

describe('useExercisePicker', () => {
  let workout: Ref<Workout | null>;
  let exercises: Ref<Exercise[]>;
  let getLatestWeight: Mock<(exerciseId: string) => Promise<number>>;
  let persist: Mock<() => Promise<unknown>>;

  beforeEach(() => {
    workout = ref<Workout | null>(makeWorkout());
    exercises = ref<Exercise[]>([
      makeExercise('ex-1'),
      makeExercise('ex-2'),
      makeExercise('ex-cardio', ExerciseCategory.CARDIO),
    ]);
    getLatestWeight = vi.fn().mockResolvedValue(0);
    persist = vi.fn().mockResolvedValue(undefined);
  });

  function createPicker() {
    return useExercisePicker({ workout, exercises, getLatestWeight, persist });
  }

  describe('open/close state', () => {
    it('starts closed', () => {
      const { isOpen, isSwapping } = createPicker();
      expect(isOpen.value).toBe(false);
      expect(isSwapping.value).toBe(false);
    });

    it('openAddModal sets isOpen and clears isSwapping', () => {
      const { isOpen, isSwapping, openAddModal } = createPicker();
      openAddModal();
      expect(isOpen.value).toBe(true);
      expect(isSwapping.value).toBe(false);
    });

    it('openSwapModal sets isSwapping true', () => {
      const { isOpen, isSwapping, openSwapModal } = createPicker();
      openSwapModal(0);
      expect(isOpen.value).toBe(true);
      expect(isSwapping.value).toBe(true);
    });

    it('close resets all state', () => {
      const { isOpen, isSwapping, openSwapModal, close } = createPicker();
      openSwapModal(0);
      close();
      expect(isOpen.value).toBe(false);
      expect(isSwapping.value).toBe(false);
    });
  });

  describe('isExerciseInWorkout', () => {
    it('returns true for exercises already in workout (add mode)', () => {
      workout.value = makeWorkout(['ex-1']);
      const { openAddModal, isExerciseInWorkout } = createPicker();
      openAddModal();
      expect(isExerciseInWorkout('ex-1')).toBe(true);
      expect(isExerciseInWorkout('ex-2')).toBe(false);
    });

    it('returns false for all exercises in swap mode', () => {
      workout.value = makeWorkout(['ex-1']);
      const { openSwapModal, isExerciseInWorkout } = createPicker();
      openSwapModal(0);
      expect(isExerciseInWorkout('ex-1')).toBe(false);
    });
  });

  describe('addExercise', () => {
    it('appends new exercise to workout', async () => {
      const { addExercise } = createPicker();
      await addExercise('ex-1');
      expect(workout.value!.exercises).toHaveLength(1);
      expect(workout.value!.exercises[0].exerciseId).toBe('ex-1');
    });

    it('skips duplicate exercises', async () => {
      workout.value = makeWorkout(['ex-1']);
      const { addExercise } = createPicker();
      await addExercise('ex-1');
      expect(workout.value!.exercises).toHaveLength(1);
    });

    it('creates 1 set for cardio exercise', async () => {
      const { addExercise } = createPicker();
      await addExercise('ex-cardio');
      expect(workout.value!.exercises[0].sets).toHaveLength(1);
      expect(workout.value!.exercises[0].sets[0].reps).toBe(0);
    });

    it('creates 3 sets for strength exercise', async () => {
      const { addExercise } = createPicker();
      await addExercise('ex-1');
      expect(workout.value!.exercises[0].sets).toHaveLength(3);
    });

    it('calls getLatestWeight and persist', async () => {
      getLatestWeight.mockResolvedValue(75);
      const { addExercise } = createPicker();
      await addExercise('ex-1');
      expect(getLatestWeight).toHaveBeenCalledWith('ex-1');
      expect(persist).toHaveBeenCalledTimes(1);
      expect(workout.value!.exercises[0].sets[0].weight).toBe(75);
    });

    it('swaps exercise at index when isSwapping', async () => {
      workout.value = makeWorkout(['ex-1', 'ex-2']);
      const { openSwapModal, addExercise } = createPicker();
      openSwapModal(0);
      await addExercise('ex-cardio', 0, true);
      expect(workout.value!.exercises[0].exerciseId).toBe('ex-cardio');
      expect(workout.value!.exercises).toHaveLength(2);
    });
  });

  describe('addExercises', () => {
    it('adds multiple exercises sequentially', async () => {
      const { addExercises } = createPicker();
      await addExercises(['ex-1', 'ex-2']);
      expect(workout.value!.exercises).toHaveLength(2);
    });

    it('skips duplicates within the batch', async () => {
      const { addExercises } = createPicker();
      await addExercises(['ex-1', 'ex-1']);
      expect(workout.value!.exercises).toHaveLength(1);
    });
  });
});
