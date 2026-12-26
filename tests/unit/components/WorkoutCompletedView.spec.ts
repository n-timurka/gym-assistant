import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import WorkoutCompletedView from '@/components/workout/WorkoutCompletedView.vue';
import { ExerciseCategory, ExerciseType, WorkoutStatus, type Workout, type WorkoutExercise } from '@/types/firebase.types';

const mockWorkout = ref<Workout | null>(null);
const mockWorkoutDuration = ref<number | undefined>(42);
const mockWorkoutSets = ref(5);
const mockWorkoutExercises = ref<WorkoutExercise[]>([]);

vi.mock('@/composables/useWorkoutDetail', () => ({
  useWorkoutDetail: () => ({
    workout: mockWorkout,
    workoutDuration: mockWorkoutDuration,
    workoutSets: mockWorkoutSets,
    workoutExercises: mockWorkoutExercises,
  }),
}));

const stubs = {
  IonCard: { template: '<div class="ion-card"><slot /></div>' },
  IonCardHeader: { template: '<div class="ion-card-header"><slot /></div>' },
  IonCardTitle: { template: '<h2 class="ion-card-title"><slot /></h2>' },
  IonCardContent: { template: '<div class="ion-card-content"><slot /></div>' },
  IonList: { template: '<div class="ion-list"><slot /></div>' },
  IonItem: { template: '<div class="ion-item"><slot /></div>' },
  IonLabel: { template: '<span class="ion-label"><slot /></span>' },
  IonBadge: { template: '<span class="ion-badge"><slot /></span>' },
  WorkoutCompletedItem: {
    props: ['exercise'],
    template: '<div class="completed-item-stub" :data-id="exercise.exerciseId" />',
  },
};

describe('WorkoutCompletedView.vue', () => {
  beforeEach(() => {
    mockWorkout.value = {
      id: 'w-1',
      userId: 'u-1',
      date: new Date(),
      status: WorkoutStatus.COMPLETED,
      exercises: [
        { exerciseId: 'ex-1', sets: [] },
        { exerciseId: 'ex-2', sets: [] },
      ],
    };
    mockWorkoutDuration.value = 42;
    mockWorkoutSets.value = 5;
    mockWorkoutExercises.value = [
      {
        exerciseId: 'ex-1',
        sets: [{ weight: 60, reps: 10, isCompleted: true }],
        exercise: {
          id: 'ex-1',
          name: 'Bench Press',
          category: ExerciseCategory.CHEST,
          type: ExerciseType.FREE_WEIGHTS,
        },
      },
      {
        exerciseId: 'ex-2',
        sets: [{ weight: 100, reps: 5, isCompleted: true }],
        exercise: {
          id: 'ex-2',
          name: 'Squat',
          category: ExerciseCategory.LEGS,
          type: ExerciseType.FREE_WEIGHTS,
        },
      },
    ];
  });

  it('renders Workout Summary metrics (Time, Exercises, Sets)', () => {
    const wrapper = mount(WorkoutCompletedView, { global: { stubs } });

    expect(wrapper.text()).toContain('Workout Summary');
    const badges = wrapper.findAll('.ion-badge').map((b) => b.text());
    expect(badges).toEqual(['42 min.', '2', '5']);
  });

  it('renders a WorkoutCompletedItem for each exercise', () => {
    const wrapper = mount(WorkoutCompletedView, { global: { stubs } });

    const items = wrapper.findAll('.completed-item-stub');
    expect(items).toHaveLength(2);
    expect(items[0].attributes('data-id')).toBe('ex-1');
    expect(items[1].attributes('data-id')).toBe('ex-2');
  });

  it('falls back to 0 exercises when workout is null', () => {
    mockWorkout.value = null;
    mockWorkoutExercises.value = [];
    const wrapper = mount(WorkoutCompletedView, { global: { stubs } });

    const badges = wrapper.findAll('.ion-badge').map((b) => b.text());
    expect(badges[1]).toBe('0');
  });
});
