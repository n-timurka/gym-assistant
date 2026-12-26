import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import ExercisesPage from '@/views/ExercisesPage.vue';
import { ExerciseCategory, ExerciseType, type Exercise } from '@/types/firebase.types';

const mockExercises = ref<Exercise[]>([]);
const mockLoading = ref(false);
const mockError = ref<string | null>(null);
const mockUnsubscribe = vi.fn();
const mockSubscribe = vi.fn(() => mockUnsubscribe);

vi.mock('@/composables/useFirebase', () => ({
  useFirebase: () => ({
    documents: mockExercises,
    loading: mockLoading,
    error: mockError,
    subscribe: mockSubscribe,
  }),
}));

const stubs = {
  IonPage: { template: '<div class="ion-page"><slot /></div>' },
  IonHeader: { template: '<header><slot /></header>' },
  IonToolbar: { template: '<div class="ion-toolbar"><slot /></div>' },
  IonTitle: { template: '<h1 class="ion-title"><slot /></h1>' },
  IonContent: { template: '<div class="ion-content"><slot /></div>' },
  IonCard: { props: ['color'], template: '<div class="ion-card" :data-color="color"><slot /></div>' },
  IonCardContent: { template: '<div class="ion-card-content"><slot /></div>' },
  IonSpinner: { template: '<div class="ion-spinner">Loading...</div>' },
  IonIcon: { template: '<i class="ion-icon" />' },
  IonChip: {
    props: ['color'],
    template: '<button class="ion-chip" :data-color="color" @click="$emit(\'click\')"><slot /></button>',
  },
  IonLabel: { template: '<span class="ion-label"><slot /></span>' },
  IonBadge: { props: ['color'], template: '<span class="ion-badge"><slot /></span>' },
  IonButton: {
    props: ['fill', 'expand'],
    template: '<button class="ion-button" @click="$emit(\'click\')"><slot /></button>',
  },
  IonButtons: { template: '<div class="ion-buttons"><slot /></div>' },
  IonSearchbar: {
    props: ['modelValue', 'placeholder', 'debounce', 'showClearButton'],
    emits: ['update:modelValue'],
    template: `
      <input
        class="ion-searchbar"
        :value="modelValue"
        @input="$emit('update:modelValue', $event.target.value)"
      />
    `,
  },
  IonList: { template: '<div class="ion-list"><slot /></div>' },
  IonModal: {
    props: ['isOpen'],
    emits: ['did-dismiss'],
    template: '<div v-if="isOpen" class="ion-modal"><slot /></div>',
  },
  ExerciseListItem: {
    props: ['exercise'],
    template: '<div class="exercise-list-item-stub" :data-id="exercise.id">{{ exercise.name }}</div>',
  },
};

const sampleExercises: Exercise[] = [
  {
    id: 'ex-1',
    name: 'Barbell Bench Press',
    category: ExerciseCategory.CHEST,
    type: ExerciseType.FREE_WEIGHTS,
  },
  {
    id: 'ex-2',
    name: 'Chest Fly Machine',
    category: ExerciseCategory.CHEST,
    type: ExerciseType.MACHINES,
  },
  {
    id: 'ex-3',
    name: 'Lat Pulldown',
    category: ExerciseCategory.BACK,
    type: ExerciseType.CABLE_MACHINE,
  },
];

describe('ExercisesPage.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockExercises.value = [...sampleExercises];
    mockLoading.value = false;
    mockError.value = null;
  });

  it('subscribes on mount and unsubscribes on unmount', () => {
    const wrapper = mount(ExercisesPage, { global: { stubs } });

    expect(mockSubscribe).toHaveBeenCalledWith(
      { orderBy: { field: 'name', direction: 'asc' } },
      expect.any(Function)
    );

    wrapper.unmount();
    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
  });

  it('renders loading and error states', () => {
    mockLoading.value = true;
    mockError.value = 'Failed to fetch exercises';

    const wrapper = mount(ExercisesPage, { global: { stubs } });

    expect(wrapper.find('.ion-spinner').exists()).toBe(true);
    expect(wrapper.find('.ion-card[data-color="danger"]').text()).toContain('Failed to fetch exercises');
  });

  it('filters exercises by search query and shows empty search message', async () => {
    const wrapper = mount(ExercisesPage, { global: { stubs } });

    expect(wrapper.findAll('.exercise-list-item-stub')).toHaveLength(3);
    expect(wrapper.find('.exercise-count').text()).toContain('Showing 3 exercises');

    await wrapper.find('.ion-searchbar').setValue('  bench ');
    expect(wrapper.findAll('.exercise-list-item-stub').map((e) => e.text())).toEqual([
      'Barbell Bench Press',
    ]);
    expect(wrapper.find('.exercise-count').text()).toMatch(/Showing 1 exercise\s+matching " {2}bench "/);

    await wrapper.find('.ion-searchbar').setValue('NonExistent');
    expect(wrapper.findAll('.exercise-list-item-stub')).toHaveLength(0);
    expect(wrapper.text()).toContain('No exercises match "NonExistent"');
  });

  it('filters by category and type, updates activeFilterCount badge, and clears filters', async () => {
    const wrapper = mount(ExercisesPage, { global: { stubs } });

    expect(wrapper.find('.ion-badge').exists()).toBe(false);

    // Open filter modal
    await wrapper.find('.search-filter-section .ion-button').trigger('click');
    expect(wrapper.find('.ion-modal').exists()).toBe(true);

    // Select Chest category and Machines type
    const chips = wrapper.findAll('.ion-modal .ion-chip');
    await chips.find((c) => c.text() === ExerciseCategory.CHEST)!.trigger('click');
    expect(wrapper.find('.ion-badge').text()).toBe('1');

    await chips.find((c) => c.text() === ExerciseType.MACHINES)!.trigger('click');
    expect(wrapper.find('.ion-badge').text()).toBe('2');

    expect(wrapper.findAll('.exercise-list-item-stub').map((e) => e.text())).toEqual([
      'Chest Fly Machine',
    ]);

    // Select combination with no matches -> filter empty state
    await chips.find((c) => c.text() === ExerciseCategory.BACK)!.trigger('click');
    expect(wrapper.text()).toContain('Try changing your filters');

    // Clear filters
    const clearBtn = wrapper.findAll('.ion-modal .ion-button').find((b) => b.text().includes('Clear Filters'))!;
    await clearBtn.trigger('click');
    expect(wrapper.find('.ion-badge').exists()).toBe(false);
    expect(wrapper.findAll('.exercise-list-item-stub')).toHaveLength(3);
  });

  it('shows database seed empty state when exercises list is empty', () => {
    mockExercises.value = [];
    const wrapper = mount(ExercisesPage, { global: { stubs } });

    expect(wrapper.text()).toContain('No exercises found');
    expect(wrapper.text()).toContain('Click the download button to seed the exercises database');
  });
});
