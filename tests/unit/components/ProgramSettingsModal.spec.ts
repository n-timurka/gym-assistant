import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import ProgramSettingsModal from '@/components/ProgramSettingsModal.vue';
import type { Program } from '@/types/firebase.types';

const mockDismiss = vi.fn();

vi.mock('@ionic/vue', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...(actual as Record<string, unknown>),
    modalController: {
      dismiss: (...args: any[]) => mockDismiss(...args),
    },
  };
});

const stubs = {
  IonHeader: { template: '<header><slot /></header>' },
  IonToolbar: { template: '<div class="ion-toolbar"><slot /></div>' },
  IonTitle: { template: '<h1 class="ion-title"><slot /></h1>' },
  IonContent: { template: '<div class="ion-content"><slot /></div>' },
  IonButtons: { template: '<div class="ion-buttons"><slot /></div>' },
  IonButton: {
    props: ['disabled', 'strong'],
    template: '<button class="ion-button" :disabled="disabled" @click="$emit(\'click\')"><slot /></button>',
  },
  IonList: { template: '<div class="ion-list"><slot /></div>' },
  IonItemGroup: { template: '<div class="ion-item-group"><slot /></div>' },
  IonItemDivider: { template: '<div class="ion-item-divider"><slot /></div>' },
  IonItem: { template: '<div class="ion-item"><slot /></div>' },
  IonLabel: { template: '<label class="ion-label"><slot /></label>' },
  IonInput: {
    props: ['modelValue', 'type', 'placeholder', 'required', 'min', 'max'],
    emits: ['update:modelValue'],
    template: `
      <input
        class="ion-input"
        :type="type || 'text'"
        :value="modelValue"
        @input="$emit('update:modelValue', type === 'number' ? Number($event.target.value) : $event.target.value)"
      />
    `,
  },
  IonTextarea: {
    props: ['modelValue', 'placeholder', 'rows'],
    emits: ['update:modelValue'],
    template: `
      <textarea
        class="ion-textarea"
        :value="modelValue"
        @input="$emit('update:modelValue', $event.target.value)"
      />
    `,
  },
  IonSelect: {
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: `
      <select class="ion-select" :value="modelValue" @change="$emit('update:modelValue', $event.target.value)">
        <slot />
      </select>
    `,
  },
  IonSelectOption: {
    props: ['value'],
    template: '<option :value="value"><slot /></option>',
  },
  IonToggle: {
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: `
      <input
        type="checkbox"
        class="ion-toggle"
        :checked="modelValue"
        @change="$emit('update:modelValue', $event.target.checked)"
      />
    `,
  },
};

describe('ProgramSettingsModal.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('initializes create mode defaults, validates name, and dismisses trimmed payload on confirm', async () => {
    const wrapper = mount(ProgramSettingsModal, { global: { stubs } });

    expect(wrapper.find('.ion-title').text()).toBe('Create Program');
    const confirmBtn = wrapper.findAll('.ion-button').find((b) => b.text().trim() === 'Create')!;
    expect(confirmBtn.attributes('disabled')).toBeDefined();

    await wrapper.findAll('.ion-input')[0].setValue('  Push Pull Legs  ');
    await wrapper.find('.ion-textarea').setValue('  6-day split  ');
    await wrapper.findAll('.ion-input')[1].setValue('6');
    await wrapper.find('.ion-select').setValue('Intermediate');
    await wrapper.find('.ion-toggle').setValue(true);

    expect(confirmBtn.attributes('disabled')).toBeUndefined();
    await confirmBtn.trigger('click');

    expect(mockDismiss).toHaveBeenCalledWith(
      {
        name: 'Push Pull Legs',
        description: '6-day split',
        workoutsPerWeek: 6,
        difficultyLevel: 'Intermediate',
        isActive: true,
      },
      'confirm'
    );
  });

  it('disables confirm when workoutsPerWeek <= 0 or name is whitespace', async () => {
    const wrapper = mount(ProgramSettingsModal, { global: { stubs } });

    await wrapper.findAll('.ion-input')[0].setValue('   ');
    const confirmBtn = wrapper.findAll('.ion-button').find((b) => b.text().trim() === 'Create')!;
    expect(confirmBtn.attributes('disabled')).toBeDefined();

    await wrapper.findAll('.ion-input')[0].setValue('Valid Name');
    await wrapper.findAll('.ion-input')[1].setValue('0');
    expect(confirmBtn.attributes('disabled')).toBeDefined();
  });

  it('pre-populates edit mode from program prop and dismisses null on cancel', async () => {
    const program: Program = {
      id: 'prog-1',
      userId: 'u-1',
      name: '5x5 Stronglifts',
      description: 'Strength base',
      workoutsPerWeek: 3,
      difficultyLevel: 'Advanced',
      isActive: true,
      workouts: [],
    };

    const wrapper = mount(ProgramSettingsModal, {
      props: { program },
      global: { stubs },
    });

    expect(wrapper.find('.ion-title').text()).toBe('Edit Program');
    const updateBtn = wrapper.findAll('.ion-button').find((b) => b.text().trim() === 'Update')!;
    expect(updateBtn.attributes('disabled')).toBeUndefined();

    const cancelBtn = wrapper.findAll('.ion-button').find((b) => b.text().trim() === 'Cancel')!;
    await cancelBtn.trigger('click');
    expect(mockDismiss).toHaveBeenCalledWith(null, 'cancel');
  });
});
