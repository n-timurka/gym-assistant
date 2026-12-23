import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  confirmEndTraining,
  confirmDeleteExercise,
  confirmClearWorkout,
  pickRestTime,
} from '@/services/workoutDialogs';

const mockPresent = vi.fn();
const mockAlertCreate = vi.fn();
const mockSheetCreate = vi.fn();

vi.mock('@ionic/vue', () => ({
  alertController: {
    create: (...args: any[]) => mockAlertCreate(...args),
  },
  actionSheetController: {
    create: (...args: any[]) => mockSheetCreate(...args),
  },
}));

function makeAlert(role: string) {
  return {
    present: mockPresent,
    onDidDismiss: () => Promise.resolve({ role }),
  };
}

function makeSheet(handler?: () => void) {
  return {
    present: mockPresent,
    onDidDismiss: () => {
      handler?.();
      return Promise.resolve({ role: 'cancel' });
    },
  };
}

describe('workoutDialogs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('confirmEndTraining', () => {
    it('creates alert with correct message when sets are completed', async () => {
      mockAlertCreate.mockResolvedValue(makeAlert('cancel'));
      await confirmEndTraining(true);
      expect(mockAlertCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          header: 'End Training',
          message: expect.stringContaining('Are you sure'),
        })
      );
    });

    it('creates alert with "No exercises completed" message when no sets done', async () => {
      mockAlertCreate.mockResolvedValue(makeAlert('cancel'));
      await confirmEndTraining(false);
      const [opts] = mockAlertCreate.mock.calls[0];
      expect(opts.message).toContain('No exercises have been completed');
    });

    it('returns true when confirmed', async () => {
      mockAlertCreate.mockResolvedValue(makeAlert('confirm'));
      const result = await confirmEndTraining(true);
      expect(result).toBe(true);
    });

    it('returns false when cancelled', async () => {
      mockAlertCreate.mockResolvedValue(makeAlert('cancel'));
      const result = await confirmEndTraining(false);
      expect(result).toBe(false);
    });
  });

  describe('confirmDeleteExercise', () => {
    it('creates alert with Delete header', async () => {
      mockAlertCreate.mockResolvedValue(makeAlert('cancel'));
      await confirmDeleteExercise();
      const [opts] = mockAlertCreate.mock.calls[0];
      expect(opts.header).toBe('Delete Exercise');
      expect(opts.buttons).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ role: 'confirm' }),
        ])
      );
    });

    it('returns true when confirmed', async () => {
      mockAlertCreate.mockResolvedValue(makeAlert('confirm'));
      expect(await confirmDeleteExercise()).toBe(true);
    });
  });

  describe('confirmClearWorkout', () => {
    it('creates alert with Clear Workout header', async () => {
      mockAlertCreate.mockResolvedValue(makeAlert('cancel'));
      await confirmClearWorkout();
      const [opts] = mockAlertCreate.mock.calls[0];
      expect(opts.header).toBe('Clear Workout');
    });

    it('returns false on cancel', async () => {
      mockAlertCreate.mockResolvedValue(makeAlert('cancel'));
      expect(await confirmClearWorkout()).toBe(false);
    });
  });

  describe('pickRestTime', () => {
    it('creates action sheet with Rest Timer header', async () => {
      mockSheetCreate.mockResolvedValue(makeSheet());
      await pickRestTime();
      const [opts] = mockSheetCreate.mock.calls[0];
      expect(opts.header).toBe('Rest Timer');
    });

    it('returns null when cancelled without selection', async () => {
      mockSheetCreate.mockResolvedValue(makeSheet());
      const result = await pickRestTime();
      expect(result).toBeNull();
    });

    it('returns selected seconds when handler fires', async () => {
      mockSheetCreate.mockImplementation((opts: any) => ({
        present: mockPresent,
        onDidDismiss: () => {
          // Simulate selecting "1 Minute" (60 seconds)
          const btn = opts.buttons.find((b: any) => b.text === '1 Minute');
          btn?.handler?.();
          return Promise.resolve({ role: 'selected' });
        },
      }));
      const result = await pickRestTime();
      expect(result).toBe(60);
    });

    it('returns 120 seconds for START TIMER default', async () => {
      mockSheetCreate.mockImplementation((opts: any) => ({
        present: mockPresent,
        onDidDismiss: () => {
          const btn = opts.buttons.find((b: any) => b.text.startsWith('START TIMER'));
          btn?.handler?.();
          return Promise.resolve({ role: 'selected' });
        },
      }));
      const result = await pickRestTime();
      expect(result).toBe(120);
    });
  });
});
