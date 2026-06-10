<template>
  <div class="soft-panel pa-5">
    <div class="d-flex align-center mb-5">
      <div>
        <p class="text-caption text-medium-emphasis mb-1">Étape {{ currentIndex + 1 }} / {{ service.steps.length }}</p>
        <h2 class="text-h6">{{ currentStep.title }}</h2>
      </div>
      <v-spacer />
      <v-chip color="primary" variant="tonal">{{ selectedPack?.title }}</v-chip>
    </div>

    <v-window v-model="currentIndex">
      <v-window-item v-for="step in service.steps" :key="step.id">
        <v-form ref="formRef">
          <div class="form-grid">
            <template v-for="field in sortedFields(step.fields)" :key="field.id">
              <v-select
                v-if="field.fieldType === 'select'"
                v-model="answers[field.fieldName]"
                :items="field.options ?? []"
                :label="field.fieldLabel"
                :rules="rules(field.required)"
              />
              <v-checkbox
                v-else-if="field.fieldType === 'checkbox'"
                v-model="answers[field.fieldName]"
                :label="field.fieldLabel"
                color="primary"
              />
              <v-textarea
                v-else-if="field.fieldType === 'textarea'"
                v-model="answers[field.fieldName]"
                :label="field.fieldLabel"
                :rules="rules(field.required)"
                rows="4"
              />
              <v-file-input
                v-else-if="field.fieldType === 'file'"
                :label="field.fieldLabel"
                variant="outlined"
                density="comfortable"
                prepend-icon="mdi-paperclip"
              />
              <v-text-field
                v-else
                v-model="answers[field.fieldName]"
                :label="field.fieldLabel"
                :type="field.fieldType === 'number' ? 'number' : field.fieldType"
                :rules="rules(field.required)"
              />
            </template>
          </div>
        </v-form>
      </v-window-item>
    </v-window>

    <div class="d-flex justify-end ga-3 mt-6">
      <v-btn :disabled="currentIndex === 0 || submitting" variant="tonal" prepend-icon="mdi-arrow-left" @click="back">
        Retour
      </v-btn>
      <v-btn
        v-if="!isLastStep"
        :loading="submitting"
        color="primary"
        append-icon="mdi-arrow-right"
        @click="next"
      >
        Continuer
      </v-btn>
      <v-btn v-else :loading="submitting" color="primary" append-icon="mdi-credit-card-outline" @click="finish">
        Valider et payer
      </v-btn>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { LegalService, ServiceField } from '~/types/api';

const props = defineProps<{
  service: LegalService;
  packId: number;
}>();

const requests = useRequestsStore();
const currentIndex = ref(0);
const submitting = ref(false);
const answers = reactive<Record<string, unknown>>({});

const currentStep = computed(() => props.service.steps[currentIndex.value]);
const isLastStep = computed(() => currentIndex.value === props.service.steps.length - 1);
const selectedPack = computed(() => props.service.packs.find((pack) => pack.id === props.packId));

const sortedFields = (fields: ServiceField[]) => [...fields].sort((a, b) => a.sortOrder - b.sortOrder);
const rules = (required: boolean) => (required ? [(value: unknown) => Boolean(value) || 'Champ obligatoire'] : []);

const next = () => {
  currentIndex.value = Math.min(currentIndex.value + 1, props.service.steps.length - 1);
};

const back = () => {
  currentIndex.value = Math.max(currentIndex.value - 1, 0);
};

const finish = async () => {
  if (!selectedPack.value) return;
  submitting.value = true;
  try {
    const request = await requests.create({ serviceId: props.service.id, packId: selectedPack.value.id });
    await requests.saveAnswers(request.id, answers, props.service.steps.length);
    await requests.submit(request.id);
    const checkoutUrl = await requests.checkout(request.id);
    if (checkoutUrl) window.location.href = checkoutUrl;
  } finally {
    submitting.value = false;
  }
};
</script>

<style scoped>
.form-grid {
  display: grid;
  gap: 18px;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
}
</style>

