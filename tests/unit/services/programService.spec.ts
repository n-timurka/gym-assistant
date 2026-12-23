import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Collections, type Program } from '@/types/firebase.types';

const {
  mockGetAll,
  mockGetById,
  mockCreate,
  mockUpdate,
  mockRemove,
  mockSubscribe,
  initCollections,
} = vi.hoisted(() => {
  const getAll = vi.fn();
  const getById = vi.fn();
  const create = vi.fn();
  const update = vi.fn();
  const remove = vi.fn();
  const subscribe = vi.fn();
  const collections: Collections[] = [];
  return {
    mockGetAll: getAll,
    mockGetById: getById,
    mockCreate: create,
    mockUpdate: update,
    mockRemove: remove,
    mockSubscribe: subscribe,
    initCollections: collections,
  };
});

vi.mock('@/composables/useFirebase', () => ({
  useFirebase: (col: Collections) => {
    initCollections.push(col);
    return {
      getAll: mockGetAll,
      getById: mockGetById,
      create: mockCreate,
      update: mockUpdate,
      remove: mockRemove,
      subscribe: mockSubscribe,
    };
  },
}));

import { programService } from '@/services/programService';

describe('programService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('initializes useFirebase with Collections.PROGRAMS', () => {
    expect(initCollections).toContain(Collections.PROGRAMS);
  });

  it('getUserPrograms queries programs for userId ordered by createdAt desc', async () => {
    const programs: Program[] = [
      {
        id: 'prog-1',
        userId: 'user-1',
        name: 'PPL',
        workoutsPerWeek: 6,
        difficultyLevel: 'Intermediate',
        isActive: true,
        workouts: [],
      },
    ];
    mockGetAll.mockResolvedValue(programs);

    const result = await programService.getUserPrograms('user-1');

    expect(mockGetAll).toHaveBeenCalledWith({
      where: [{ field: 'userId', operator: '==', value: 'user-1' }],
      orderBy: { field: 'createdAt', direction: 'desc' },
    });
    expect(result).toEqual(programs);
  });

  it('getProgramById delegates to getById', async () => {
    const program: Program = {
      id: 'prog-1',
      userId: 'user-1',
      name: '5x5',
      workoutsPerWeek: 3,
      difficultyLevel: 'Beginner',
      isActive: true,
      workouts: [],
    };
    mockGetById.mockResolvedValue(program);

    const result = await programService.getProgramById('prog-1');

    expect(mockGetById).toHaveBeenCalledWith('prog-1');
    expect(result).toEqual(program);
  });

  it('createProgram delegates to create', async () => {
    const payload = {
      userId: 'user-1',
      name: 'Upper Lower',
      workoutsPerWeek: 4,
      difficultyLevel: 'Intermediate',
      isActive: false,
      workouts: [],
    };
    mockCreate.mockResolvedValue('prog-new');

    const result = await programService.createProgram(payload);

    expect(mockCreate).toHaveBeenCalledWith(payload);
    expect(result).toBe('prog-new');
  });

  it('updateProgram delegates to update', async () => {
    mockUpdate.mockResolvedValue(true);

    const result = await programService.updateProgram('prog-1', { name: 'Updated PPL' });

    expect(mockUpdate).toHaveBeenCalledWith('prog-1', { name: 'Updated PPL' });
    expect(result).toBe(true);
  });

  it('deleteProgram delegates to remove', async () => {
    mockRemove.mockResolvedValue(true);

    const result = await programService.deleteProgram('prog-1');

    expect(mockRemove).toHaveBeenCalledWith('prog-1');
    expect(result).toBe(true);
  });

  it('subscribeUserPrograms subscribes with userId filter and orderBy createdAt desc', () => {
    const unsub = vi.fn();
    const callback = vi.fn();
    mockSubscribe.mockReturnValue(unsub);

    const result = programService.subscribeUserPrograms('user-1', callback);

    expect(mockSubscribe).toHaveBeenCalledWith(
      {
        where: [{ field: 'userId', operator: '==', value: 'user-1' }],
        orderBy: { field: 'createdAt', direction: 'desc' },
      },
      callback
    );
    expect(result).toBe(unsub);
  });
});
