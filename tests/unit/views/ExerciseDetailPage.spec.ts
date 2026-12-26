import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import ExerciseDetailPage from '@/views/ExerciseDetailPage.vue';
import {
  Collections,
  ExerciseCategory,
  ExerciseType,
  type Exercise,
  type Progress,
} from '@/types/firebase.types';

const mockExercise = ref<Exercise | null>(null);
const mockExerciseLoading = ref(false);
const mockGetById = vi.fn();

const mockProgressRecords = ref<Progress[]>([]);
const mockProgressLoading = ref(false);
const mockGetProgressRecords = vi.fn();

const mockCurrentUser = ref<{ uid: string; email: string } | null>({
  uid: 'user-1',
  email: 'test@example.com',
});

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 'ex-1' } }),
}));

vi.mock('@/composables/useAuth', () => ({
  useAuth: () => ({
    currentUser: mockCurrentUser,
  }),
}));

vi.mock('@/composables/useFirebase', () => ({
  useFirebase: (collectionName: Collections) => {
    if (collectionName === Collections.EXERCISES) {
      return {
        getById: mockGetById,
        loading: mockExerciseLoading,
        document: mockExercise,
      };
    }
    return {
      getAll: mockGetProgressRecords,
      loading: mockProgressLoading,
      documents: mockProgressRecords,
    };
  },
}));

const stubs = {
  IonPage: { template: '<div class="ion-page"><slot /></div>' },
  IonHeader: { template: '<header><slot /></header>' },
  IonToolbar: { template: '<div class="ion-toolbar"><slot /></div>' },
  IonButtons: { template: '<div class="ion-buttons"><slot /></div>' },
  IonBackButton: { props: ['defaultHref'], template: '<button class="ion-back-button" />' },
  IonContent: { template: '<div class="ion-content"><slot /></div>' },
  IonIcon: { template: '<i class="ion-icon" />' },
  IonLabel: { template: '<span class="ion-label"><slot /></span>' },
  IonSegment: {
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="ion-segment"><slot /></div>',
  },
  IonSegmentButton: {
    props: ['value'],
    template: `<button class="ion-segment-button" :data-value="value" @click="$parent.$emit('update:modelValue', value)"><slot /></button>`,
  },
  IonCard: { template: '<div class="ion-card"><slot /></div>' },
  IonCardContent: { template: '<div class="ion-card-content"><slot /></div>' },
  IonCardHeader: { template: '<div class="ion-card-header"><slot /></div>' },
  IonCardTitle: { template: '<h2 class="ion-card-title"><slot /></h2>' },
  IonButton: { props: ['routerLink'], template: '<button class="ion-button"><slot /></button>' },
  IonSpinner: { template: '<div class="ion-spinner">Loading...</div>' },
  IonList: { template: '<div class="ion-list"><slot /></div>' },
  IonItem: { template: '<div class="ion-item"><slot /></div>' },
  IonNote: { template: '<span class="ion-note"><slot /></span>' },
  ExerciseImage: { props: ['exerciseId', 'size'], template: '<div class="exercise-image-stub" />' },
  ExerciseTypeLabel: { props: ['type'], template: '<span class="type-label-stub">{{ type }}</span>' },
  ExerciseCategoryLabel: { props: ['category'], template: '<span class="category-label-stub">{{ category }}</span>' },
  SimilarExercisesList: { props: ['exercise'], template: '<div class="similar-exercises-stub" />' },
};

const strengthExercise: Exercise = {
  id: 'ex-1',
  extId: 'bench-press',
  name: 'Barbell Bench Press',
  category: ExerciseCategory.CHEST,
  type: ExerciseType.FREE_WEIGHTS,
  description: 'Classic chest press.',
  primaryMuscles: ['Pectoralis Major'],
  secondaryMuscles: ['Triceps'],
  howTo: ['Lie on bench', 'Press bar up'],
};

const cardioExercise: Exercise = {
  id: 'ex-1',
  extId: 'treadmill',
  name: 'Treadmill Run',
  category: ExerciseCategory.CARDIO,
  type: ExerciseType.MACHINES,
};

describe('ExerciseDetailPage.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockExercise.value = null;
    mockExerciseLoading.value = false;
    mockProgressRecords.value = [];
    mockProgressLoading.value = false;
    mockCurrentUser.value = { uid: 'user-1', email: 'test@example.com' };
    mockGetById.mockResolvedValue(null);
    mockGetProgressRecords.mockResolvedValue([]);
  });

  it('renders loading spinner while exercise is loading', () => {
    mockExerciseLoading.value = true;
    const wrapper = mount(ExerciseDetailPage, { global: { stubs } });
    expect(wrapper.find('.ion-spinner').exists()).toBe(true);
  });

  it('renders Exercise not found state when exercise is missing', async () => {
    const wrapper = mount(ExerciseDetailPage, { global: { stubs } });
    await flushPromises();

    expect(wrapper.text()).toContain('Exercise not found');
    expect(wrapper.text()).toContain('Go Back');
  });

  it('renders Description, Progress (strength kg + sorted records), and Similar tabs', async () => {
    mockExercise.value = strengthExercise;
    mockGetProgressRecords.mockImplementation(async () => {
      mockProgressRecords.value = [
        { id: 'p-old', userId: 'user-1', exerciseId: 'ex-1', date: new Date('2026-01-01'), weight: 70 } as Progress,
        { id: 'p-new', userId: 'user-1', exerciseId: 'ex-1', date: new Date('2026-03-01'), weight: 85 } as Progress,
      ];
      return mockProgressRecords.value;
    });

    const wrapper = mount(ExerciseDetailPage, { global: { stubs } });
    await flushPromises();

    expect(mockGetById).toHaveBeenCalledWith('ex-1');
    expect(mockGetProgressRecords).toHaveBeenCalledWith({
      where: [
        { field: 'userId', operator: '==', value: 'user-1' },
        { field: 'exerciseId', operator: '==', value: 'ex-1' },
      ],
    });

    // Description tab active by default
    expect(wrapper.text()).toContain('Classic chest press.');
    expect(wrapper.text()).toContain('Pectoralis Major');
    expect(wrapper.text()).toContain('Triceps');
    expect(wrapper.text()).toContain('Lie on bench');

    // Switch to Progress tab
    await wrapper.find('.ion-segment-button[data-value="progress"]').trigger('click');
    expect(wrapper.text()).toContain('Current Weight');
    expect(wrapper.find('.current-weight h2').text()).toBe('85 kg');
    const historyWeights = wrapper.findAll('.weight-value').map((n) => n.text());
    expect(historyWeights).toEqual(['85 kg', '70 kg']);

    // Switch to Similar tab
    await wrapper.find('.ion-segment-button[data-value="similar"]').trigger('click');
    expect(wrapper.find('.similar-exercises-stub').exists()).toBe(true);
  });

  it('displays Best Time in min for cardio exercises', async () => {
    mockExercise.value = cardioExercise;
    mockGetProgressRecords.mockImplementation(async () => {
      mockProgressRecords.value = [
        { id: 'p-1', userId: 'user-1', exerciseId: 'ex-1', date: new Date('2026-02-01'), weight: 35 } as Progress,
        { id: 'p-2', userId: 'user-1', exerciseId: 'ex-1', date: new Date('2026-03-01'), weight: 28 } as Progress,
      ];
      return mockProgressRecords.value;
    });

    const wrapper = mount(ExerciseDetailPage, { global: { stubs } });
    await flushPromises();

    await wrapper.find('.ion-segment-button[data-value="progress"]').trigger('click');
    expect(wrapper.text()).toContain('Best Time');
    expect(wrapper.find('.current-weight h2').text()).toBe('35 min');
  });

  it('skips progress query when no user is authenticated and shows empty progress state', async () => {
    mockCurrentUser.value = null;
    mockExercise.value = strengthExercise;

    const wrapper = mount(ExerciseDetailPage, { global: { stubs } });
    await flushPromises();

    expect(mockGetProgressRecords).not.toHaveBeenCalled();

    await wrapper.find('.ion-segment-button[data-value="progress"]').trigger('click');
    expect(wrapper.text()).toContain('No Progress Yet');
  });
});
