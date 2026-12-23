import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import SimilarExercisesList from '@/components/SimilarExercisesList.vue';
import { ExerciseCategory, ExerciseType, type Exercise } from '@/types/firebase.types';

const mockGetAll = vi.fn();

vi.mock('@/composables/useFirebase', () => ({
  useFirebase: () => ({
    getAll: mockGetAll,
  }),
}));

const stubs = {
  IonSpinner: { template: '<div class="ion-spinner">Loading...</div>' },
  IonList: { template: '<div class="ion-list"><slot /></div>' },
  IonCard: { template: '<div class="ion-card"><slot /></div>' },
  IonCardContent: { template: '<div class="ion-card-content"><slot /></div>' },
  IonIcon: { template: '<i class="ion-icon" />' },
  ExerciseListItem: {
    props: ['exercise'],
    template: '<div class="exercise-list-item-stub" :data-id="exercise.id">{{ exercise.name }}</div>',
  },
};

function makeExercise(id: string, similar?: string[]): Exercise {
  return {
    id,
    name: `Exercise ${id}`,
    category: ExerciseCategory.CHEST,
    type: ExerciseType.FREE_WEIGHTS,
    similar,
  };
}

describe('SimilarExercisesList.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders empty state without querying when similar list is empty', async () => {
    const wrapper = mount(SimilarExercisesList, {
      props: { exercise: makeExercise('ex-main', []) },
      global: { stubs },
    });
    await flushPromises();

    expect(mockGetAll).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('No similar exercises found.');
  });

  it('batches queries by 30 IDs, deduplicates, and preserves similar order', async () => {
    const ids = Array.from({ length: 35 }, (_, i) => `ex-${i + 1}`);
    const withDuplicate = [...ids, 'ex-1', ''];

    mockGetAll
      .mockResolvedValueOnce(ids.slice(0, 30).reverse().map((id) => makeExercise(id)))
      .mockResolvedValueOnce(ids.slice(30).reverse().map((id) => makeExercise(id)));

    const wrapper = mount(SimilarExercisesList, {
      props: { exercise: makeExercise('ex-main', withDuplicate) },
      global: { stubs },
    });
    await flushPromises();

    expect(mockGetAll).toHaveBeenCalledTimes(2);
    expect(mockGetAll).toHaveBeenNthCalledWith(1, {
      where: [{ field: 'documentId', operator: 'in', value: ids.slice(0, 30) }],
    });
    expect(mockGetAll).toHaveBeenNthCalledWith(2, {
      where: [{ field: 'documentId', operator: 'in', value: ids.slice(30) }],
    });

    const renderedIds = wrapper
      .findAll('.exercise-list-item-stub')
      .map((el) => el.attributes('data-id'));
    expect(renderedIds).toEqual(ids);
  });

  it('ignores stale responses when similar prop changes mid-flight', async () => {
    let resolveFirst!: (val: Exercise[]) => void;
    let resolveSecond!: (val: Exercise[]) => void;

    mockGetAll
      .mockImplementationOnce(() => new Promise<Exercise[]>((r) => { resolveFirst = r; }))
      .mockImplementationOnce(() => new Promise<Exercise[]>((r) => { resolveSecond = r; }));

    const wrapper = mount(SimilarExercisesList, {
      props: { exercise: makeExercise('ex-main', ['ex-old']) },
      global: { stubs },
    });

    expect(wrapper.find('.ion-spinner').exists()).toBe(true);

    await wrapper.setProps({ exercise: makeExercise('ex-main', ['ex-new']) });

    resolveSecond([makeExercise('ex-new')]);
    await flushPromises();

    resolveFirst([makeExercise('ex-old')]);
    await flushPromises();

    const renderedIds = wrapper
      .findAll('.exercise-list-item-stub')
      .map((el) => el.attributes('data-id'));
    expect(renderedIds).toEqual(['ex-new']);
  });
});
