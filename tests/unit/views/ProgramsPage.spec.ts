import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import ProgramsPage from '@/views/ProgramsPage.vue';
import type { Program } from '@/types/firebase.types';

const mockCurrentUser = ref<{ uid: string; email: string } | null>({
  uid: 'user-1',
  email: 'test@example.com',
});
const mockPush = vi.fn();
const mockUnsubscribe = vi.fn();
const mockSubscribeUserPrograms = vi.fn();
const mockCreateProgram = vi.fn();
const mockUpdateProgram = vi.fn();
const mockDeleteProgram = vi.fn();
const mockModalCreate = vi.fn();
const mockAlertCreate = vi.fn();

vi.mock('@/composables/useAuth', () => ({
  useAuth: () => ({ currentUser: mockCurrentUser }),
}));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock('@/services/programService', () => ({
  programService: {
    subscribeUserPrograms: (...args: any[]) => mockSubscribeUserPrograms(...args),
    createProgram: (...args: any[]) => mockCreateProgram(...args),
    updateProgram: (...args: any[]) => mockUpdateProgram(...args),
    deleteProgram: (...args: any[]) => mockDeleteProgram(...args),
  },
}));

vi.mock('@ionic/vue', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...(actual as Record<string, unknown>),
    modalController: { create: (...args: any[]) => mockModalCreate(...args) },
    alertController: { create: (...args: any[]) => mockAlertCreate(...args) },
  };
});

const stubs = {
  AppLayout: {
    props: ['title', 'loading'],
    template: '<div class="app-layout" :data-loading="loading"><slot /></div>',
  },
  EmptyState: {
    props: ['title', 'description', 'action'],
    template: '<div class="empty-state-stub"><button class="empty-action" @click="action?.onClick">{{ action?.label }}</button></div>',
  },
  IonList: { template: '<div class="ion-list"><slot /></div>' },
  IonCard: {
    props: ['button', 'color'],
    emits: ['click'],
    template: '<div class="ion-card" @click="$emit(\'click\')"><slot /></div>',
  },
  IonCardHeader: { template: '<div class="ion-card-header"><slot /></div>' },
  IonCardTitle: { template: '<h2 class="ion-card-title"><slot /></h2>' },
  IonCardSubtitle: { template: '<div class="ion-card-subtitle"><slot /></div>' },
  IonCardContent: { template: '<div class="ion-card-content"><slot /></div>' },
  IonBadge: { props: ['color'], template: '<span class="ion-badge"><slot /></span>' },
  IonChip: { props: ['color'], template: '<span class="ion-chip"><slot /></span>' },
  IonButton: {
    props: ['shape', 'color'],
    emits: ['click'],
    template: '<button class="ion-button" :data-color="color" @click="$emit(\'click\', $event)"><slot /></button>',
  },
  IonIcon: { template: '<i class="ion-icon" />' },
  IonFab: { template: '<div class="ion-fab"><slot /></div>' },
  IonFabButton: {
    emits: ['click'],
    template: '<button class="ion-fab-button" @click="$emit(\'click\')"><slot /></button>',
  },
};

const sampleProgram: Program = {
  id: 'prog-1',
  userId: 'user-1',
  name: 'PPL Split',
  description: '6 days',
  workoutsPerWeek: 6,
  difficultyLevel: 'Intermediate',
  isActive: true,
  workouts: [],
};

describe('ProgramsPage.vue', () => {
  let subCallback: (data: Program[]) => void;

  beforeEach(() => {
    vi.clearAllMocks();
    mockCurrentUser.value = { uid: 'user-1', email: 'test@example.com' };
    mockSubscribeUserPrograms.mockImplementation((_uid: string, cb: (data: Program[]) => void) => {
      subCallback = cb;
      return mockUnsubscribe;
    });
  });

  it('subscribes to user programs on mount, renders empty state, and unsubscribes on unmount', () => {
    const wrapper = mount(ProgramsPage, { global: { stubs } });

    expect(mockSubscribeUserPrograms).toHaveBeenCalledWith('user-1', expect.any(Function));
    subCallback([]);
    expect(wrapper.find('.empty-state-stub').exists()).toBe(true);

    wrapper.unmount();
    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
  });

  it('creates a new program when Create modal confirms', async () => {
    mockModalCreate.mockResolvedValue({
      present: vi.fn(),
      onWillDismiss: () =>
        Promise.resolve({
          role: 'confirm',
          data: {
            name: 'New Program',
            description: 'Desc',
            workoutsPerWeek: 4,
            difficultyLevel: 'Beginner',
            isActive: true,
          },
        }),
    });
    mockCreateProgram.mockResolvedValue('prog-new');

    const wrapper = mount(ProgramsPage, { global: { stubs } });
    subCallback([]);
    await flushPromises();

    await wrapper.find('.ion-fab-button').trigger('click');
    await flushPromises();

    expect(mockCreateProgram).toHaveBeenCalledWith({
      userId: 'user-1',
      name: 'New Program',
      description: 'Desc',
      workoutsPerWeek: 4,
      difficultyLevel: 'Beginner',
      isActive: true,
      workouts: [],
    });
  });

  it('renders programs, edits program, deletes via alert, and navigates on card click', async () => {
    const wrapper = mount(ProgramsPage, { global: { stubs } });
    subCallback([sampleProgram]);
    await flushPromises();

    expect(wrapper.text()).toContain('PPL Split');
    expect(wrapper.text()).toContain('Active');
    expect(wrapper.text()).toContain('Intermediate');

    // Navigate to detail
    await wrapper.find('.ion-card').trigger('click');
    expect(mockPush).toHaveBeenCalledWith('/programs/prog-1');

    // Edit program
    mockModalCreate.mockResolvedValue({
      present: vi.fn(),
      onWillDismiss: () =>
        Promise.resolve({
          role: 'confirm',
          data: { name: 'PPL Updated' },
        }),
    });
    mockUpdateProgram.mockResolvedValue(true);

    const buttons = wrapper.findAll('.ion-card .ion-button');
    await buttons[0].trigger('click');
    await flushPromises();

    expect(mockUpdateProgram).toHaveBeenCalledWith('prog-1', { name: 'PPL Updated' });

    // Delete program
    const mockPresent = vi.fn();
    mockAlertCreate.mockResolvedValue({ present: mockPresent });
    mockDeleteProgram.mockResolvedValue(true);

    await buttons[1].trigger('click');
    await flushPromises();

    expect(mockAlertCreate).toHaveBeenCalledTimes(1);
    const [alertConfig] = mockAlertCreate.mock.calls[0];
    const deleteBtn = alertConfig.buttons.find((b: any) => b.text === 'Delete');
    await deleteBtn.handler();
    expect(mockDeleteProgram).toHaveBeenCalledWith('prog-1');
  });
});
