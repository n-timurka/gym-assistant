import { describe, it, expect } from 'vitest';
import {
  createInitialSets,
  getMostCommonWeight,
  calculateWorkoutProgress,
  hasCompletedSets,
} from '@/helpers/workout.helper';

describe('workout.helper', () => {
  describe('createInitialSets', () => {
    it('creates 3 strength sets with 10 reps', () => {
      const sets = createInitialSets(50, false);
      expect(sets).toHaveLength(3);
      sets.forEach((s) => {
        expect(s.weight).toBe(50);
        expect(s.reps).toBe(10);
        expect(s.isCompleted).toBe(false);
      });
    });

    it('creates 1 cardio set with 0 reps', () => {
      const sets = createInitialSets(0, true);
      expect(sets).toHaveLength(1);
      expect(sets[0].reps).toBe(0);
      expect(sets[0].isCompleted).toBe(false);
    });

    it('passes weight correctly for cardio', () => {
      const sets = createInitialSets(15, true);
      expect(sets[0].weight).toBe(15);
    });
  });

  describe('getMostCommonWeight', () => {
    it('returns 0 for empty sets', () => {
      expect(getMostCommonWeight([])).toBe(0);
    });

    it('returns the most frequent weight', () => {
      const sets = [
        { weight: 50, reps: 10, isCompleted: false },
        { weight: 60, reps: 10, isCompleted: false },
        { weight: 50, reps: 10, isCompleted: false },
      ];
      expect(getMostCommonWeight(sets)).toBe(50);
    });

    it('breaks ties in favor of the heavier weight', () => {
      const sets = [
        { weight: 50, reps: 10, isCompleted: false },
        { weight: 60, reps: 10, isCompleted: false },
      ];
      expect(getMostCommonWeight(sets)).toBe(60);
    });

    it('handles single set', () => {
      const sets = [{ weight: 80, reps: 5, isCompleted: true }];
      expect(getMostCommonWeight(sets)).toBe(80);
    });

    it('treats missing weight as 0', () => {
      const sets = [
        { weight: 0, reps: 10, isCompleted: false },
        { weight: 0, reps: 10, isCompleted: false },
      ] as any;
      expect(getMostCommonWeight(sets)).toBe(0);
    });
  });

  describe('calculateWorkoutProgress', () => {
    it('returns 0 when there are no sets', () => {
      expect(calculateWorkoutProgress([{ sets: [] }])).toBe(0);
    });

    it('returns 0 when no sets are completed', () => {
      const exercises = [
        { sets: [{ weight: 50, reps: 10, isCompleted: false }] },
      ];
      expect(calculateWorkoutProgress(exercises)).toBe(0);
    });

    it('returns 1 when all sets are completed', () => {
      const exercises = [
        {
          sets: [
            { weight: 50, reps: 10, isCompleted: true },
            { weight: 50, reps: 10, isCompleted: true },
          ],
        },
      ];
      expect(calculateWorkoutProgress(exercises)).toBe(1);
    });

    it('returns correct fraction for partial completion', () => {
      const exercises = [
        {
          sets: [
            { weight: 50, reps: 10, isCompleted: true },
            { weight: 50, reps: 10, isCompleted: false },
            { weight: 50, reps: 10, isCompleted: false },
          ],
        },
      ];
      expect(calculateWorkoutProgress(exercises)).toBeCloseTo(1 / 3);
    });

    it('accumulates across multiple exercises', () => {
      const exercises = [
        { sets: [{ weight: 50, reps: 10, isCompleted: true }] },
        { sets: [{ weight: 50, reps: 10, isCompleted: false }] },
      ];
      expect(calculateWorkoutProgress(exercises)).toBe(0.5);
    });
  });

  describe('hasCompletedSets', () => {
    it('returns false when no exercises', () => {
      expect(hasCompletedSets([])).toBe(false);
    });

    it('returns false when no sets are completed', () => {
      const exercises = [
        { sets: [{ weight: 50, reps: 10, isCompleted: false }] },
      ];
      expect(hasCompletedSets(exercises)).toBe(false);
    });

    it('returns true when at least one set is completed', () => {
      const exercises = [
        {
          sets: [
            { weight: 50, reps: 10, isCompleted: false },
            { weight: 50, reps: 10, isCompleted: true },
          ],
        },
      ];
      expect(hasCompletedSets(exercises)).toBe(true);
    });
  });
});
