import { computed, ref } from 'vue';
import type { WorkoutDetailContext } from '@/composables/useWorkoutDetail';
import {
  WorkoutStatus,
  type Exercise,
  type Workout,
  type WorkoutExercise,
} from '@/types/firebase.types';
import { calculateWorkoutProgress } from '@/helpers/workout.helper';
import { formatDate } from '@/helpers/date.helper';

export function createMockWorkoutDetailContext(overrides: {
  workout?: Workout | null;
  exercises?: Exercise[];
  workoutDuration?: number;
  loading?: boolean;
} = {}): WorkoutDetailContext {
  const workout = ref<Workout | null>(
    overrides.workout === undefined
      ? {
          id: 'w-1',
          userId: 'user-1',
          date: new Date(2026, 4, 15, 12, 0, 0),
          status: WorkoutStatus.PLANNED,
          exercises: [],
        }
      : overrides.workout,
  );
  const exercises = ref<Exercise[]>(overrides.exercises ?? []);
  const loading = ref(overrides.loading ?? false);
  const isPickerOpen = ref(false);
  const isSwapping = ref(false);

  const workoutExercises = computed<WorkoutExercise[]>(() =>
    (workout.value?.exercises ?? []).map((we) => ({
      ...we,
      exercise: we.exercise ?? exercises.value.find((e) => e.id === we.exerciseId),
    })),
  );

  const workoutDateDisplay = computed(() =>
    workout.value?.date ? formatDate(workout.value.date) : 'Workout',
  );
  const workoutStatus = computed(
    () => workout.value?.status || WorkoutStatus.PLANNED,
  );
  const workoutProgress = computed(() =>
    calculateWorkoutProgress(workoutExercises.value),
  );
  const workoutDuration = computed(() => overrides.workoutDuration ?? 45);
  const workoutSets = computed(
    () =>
      workout.value?.exercises.reduce(
        (sum, ex) => sum + ex.sets.filter((s) => s.isCompleted).length,
        0,
      ) || 0,
  );

  return {
    workout,
    exercises,
    workoutDuration,
    workoutSets,
    loading,
    workoutDateDisplay,
    workoutStatus,
    workoutExercises,
    workoutProgress,
    startTraining: cy.spy().as('startTraining'),
    endTraining: cy.spy().as('endTraining'),
    reorderExercises: cy.spy().as('reorderExercises'),
    saveWorkoutDebounced: cy.spy().as('saveWorkoutDebounced'),
    clearWorkout: cy.spy().as('clearWorkout'),
    deleteExercise: cy.spy().as('deleteExercise'),
    addSet: cy.spy().as('addSet'),
    removeSet: cy.spy().as('removeSet'),
    requestRestTimer: cy.spy().as('requestRestTimer'),
    isPickerOpen,
    isSwapping,
    openAddModal: cy.spy(() => {
      isPickerOpen.value = true;
    }).as('openAddModal'),
    openSwapModal: cy.spy(() => {
      isSwapping.value = true;
      isPickerOpen.value = true;
    }).as('openSwapModal'),
    closePicker: cy.spy(() => {
      isPickerOpen.value = false;
      isSwapping.value = false;
    }).as('closePicker'),
    isExerciseInWorkout: (id: string | number) =>
      !!workout.value?.exercises.some((ex) => String(ex.exerciseId) === String(id)),
    addExercise: cy.spy().as('addExercise'),
    addExercises: cy.spy().as('addExercises'),
  };
}
