import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ref } from 'vue';
import { ExerciseCategory, ExerciseType, type Exercise } from '@/types/firebase.types';

const mockExercises = ref<Exercise[]>([]);
const mockSubscribe = vi.fn(() => vi.fn());
const mockError = ref<string | null>(null);

vi.mock('@/composables/useFirebase', () => ({
  useFirebase: () => ({
    documents: mockExercises,
    error: mockError,
    subscribe: mockSubscribe,
  }),
}));

function makeExercise(id: string, name: string, category = ExerciseCategory.CHEST): Exercise {
  return { id, name, category, type: ExerciseType.FREE_WEIGHTS };
}

describe('useExerciseStore', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    vi.resetModules();
    mockExercises.value = [];
  });

  it('calls subscribe once on first use', async () => {
    const { useExerciseStore } = await import('@/stores/exerciseStore');
    useExerciseStore();
    expect(mockSubscribe).toHaveBeenCalledTimes(1);
    expect(mockSubscribe).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { field: 'name', direction: 'asc' },
      }),
      expect.any(Function)
    );
  });

  it('does not subscribe again on subsequent calls (singleton)', async () => {
    const { useExerciseStore } = await import('@/stores/exerciseStore');
    const store1 = useExerciseStore();
    expect(store1.loading.value).toBe(true);

    store1.ensureSubscribed();
    useExerciseStore();
    expect(mockSubscribe).toHaveBeenCalledTimes(1);

    const [, callback] = mockSubscribe.mock.calls[0] as unknown as [unknown, () => void];
    callback();
    expect(store1.loading.value).toBe(false);
  });

  describe('getExercise', () => {
    it('returns null for null/undefined id', async () => {
      const { useExerciseStore } = await import('@/stores/exerciseStore');
      const { getExercise } = useExerciseStore();
      const ex = getExercise(ref(null));
      expect(ex.value).toBeNull();
    });

    it('returns matching exercise by string id', async () => {
      mockExercises.value = [makeExercise('abc', 'Bench Press')];
      const { useExerciseStore } = await import('@/stores/exerciseStore');
      const { getExercise } = useExerciseStore();
      const ex = getExercise('abc');
      expect(ex.value?.name).toBe('Bench Press');
    });

    it('returns null when no match', async () => {
      mockExercises.value = [makeExercise('abc', 'Bench Press')];
      const { useExerciseStore } = await import('@/stores/exerciseStore');
      const { getExercise } = useExerciseStore();
      const ex = getExercise('xyz');
      expect(ex.value).toBeNull();
    });

    it('coerces numeric id to string', async () => {
      mockExercises.value = [makeExercise('123', 'Squat')];
      const { useExerciseStore } = await import('@/stores/exerciseStore');
      const { getExercise } = useExerciseStore();
      const ex = getExercise(123);
      expect(ex.value?.name).toBe('Squat');
    });
  });

  describe('findExercise', () => {
    it('finds by string id', async () => {
      mockExercises.value = [makeExercise('e1', 'Deadlift')];
      const { useExerciseStore } = await import('@/stores/exerciseStore');
      const { findExercise } = useExerciseStore();
      expect(findExercise('e1')?.name).toBe('Deadlift');
    });

    it('returns undefined when not found', async () => {
      mockExercises.value = [];
      const { useExerciseStore } = await import('@/stores/exerciseStore');
      const { findExercise } = useExerciseStore();
      expect(findExercise('nope')).toBeUndefined();
    });
  });
});
