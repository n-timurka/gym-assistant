<script setup lang="ts">
import { ref, computed } from 'vue';
import { useOptionalWorkoutDetail } from '@/composables/useWorkoutDetail';
import {
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonLabel,
  IonContent,
  IonList,
  IonSearchbar,
  IonListHeader,
  IonChip
} from '@ionic/vue';
import { addCircleOutline } from 'ionicons/icons';
import { ExerciseCategory, type Exercise } from '@/types/firebase.types';
import ExerciseListItem from '@/components/ExerciseListItem.vue';

const props = withDefaults(defineProps<{
  isOpen?: boolean;
  allExercises?: Exercise[];
  isExerciseInWorkout?: (id: string | number) => boolean;
  isSwapping?: boolean;
}>(), {
  isOpen: undefined,
  allExercises: undefined,
  isExerciseInWorkout: undefined,
  isSwapping: undefined,
});

const detail = useOptionalWorkoutDetail();
const emit = defineEmits<{
  (e: 'add-exercise', id: string): void;
  (e: 'close'): void;
}>();

const isOpen = computed(() => props.isOpen !== undefined ? props.isOpen : (detail?.isPickerOpen.value ?? false));
const isSwapping = computed(() => props.isSwapping !== undefined ? props.isSwapping : (detail?.isSwapping.value ?? false));
const availableExercises = computed(() => props.allExercises ?? detail?.exercises.value ?? []);
const checkExerciseInWorkout = (id: string | number) =>
  props.isExerciseInWorkout ? props.isExerciseInWorkout(id) : (detail?.isExerciseInWorkout(id) ?? false);

const closeModal = () => {
  detail?.closePicker();
  emit('close');
};

const searchQuery = ref('');
const categories = Object.values(ExerciseCategory);
const selectedCategory = ref(ExerciseCategory.CHEST);

const selectCategory = (category: ExerciseCategory) => {
  if (selectedCategory.value === category) return;

  selectedCategory.value = category;
}
const categoryExercises = computed(
  () => availableExercises.value.filter(e => e.category === selectedCategory.value)
);

const handleAddExercise = (id: string) => {
  emit('add-exercise', id);
  closeModal();
};
</script>

<template>
  <ion-modal
    :isOpen="isOpen"
    @did-dismiss="closeModal"
  >
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ isSwapping ? 'Swap Exercise' : 'Add Exercise' }}</ion-title>
        <ion-buttons slot="end">
          <ion-button @click="closeModal">
            Close
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-searchbar
        v-model="searchQuery"
        placeholder="Search exercises..."
      />

      <ion-toolbar>
        <ion-chip
          v-for="category in categories"
          :key="category"
          :outline="selectedCategory !== category"
          @click="selectCategory(category)"
        >
          {{ category }}
        </ion-chip>
      </ion-toolbar>

      <ion-list class="ion-padding-horizontal">
        <ion-list-header>
          <ion-label>{{ selectedCategory }}</ion-label>
        </ion-list-header>
        <exercise-list-item
          v-for="ex in categoryExercises"
          :key="ex.id"
          :exercise="ex"
          :displayCategory="false"
          :detailIcon="addCircleOutline"
          :isLink="false"
          :disabled="checkExerciseInWorkout(ex.id)"
          @click="handleAddExercise(ex.id)"
        />
      </ion-list>
    </ion-content>
  </ion-modal>
</template>

<style scoped>
.disabled-exercise {
  opacity: 0.5;
}
.already-done-text {
    font-size: 0.8rem;
    color: var(--ion-color-medium);
    font-style: italic;
}
</style>
