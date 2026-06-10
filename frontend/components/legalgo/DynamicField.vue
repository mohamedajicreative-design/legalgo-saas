<template>
  <div class="dynamic-field">
    <div v-if="isChoiceCard" class="choice-field">
      <div class="field-label">
        <span>{{ field.fieldLabel }}</span>
        <span v-if="field.required" class="required">*</span>
      </div>

      <div class="choice-grid">
        <ChoiceCard
          v-for="option in normalizedOptions"
          :key="String(option.value)"
          :title="option.label"
          :description="option.description"
          :icon="option.icon"
          :badge="option.badge"
          :selected="modelValue === option.value"
          @select="update(option.value)"
        />
      </div>

      <p v-if="error" class="field-error">{{ error }}</p>
    </div>

    <CompanyAutocomplete
      v-else-if="isCompanyAutocomplete"
      :model-value="modelValue"
      :label="field.fieldLabel"
      :error="error"
      :hint="companyHint"
      @update:model-value="update"
      @fill-fields="(value) => emit('fill-fields', value)"
    />

    <v-radio-group
      v-else-if="field.fieldType === 'radio'"
      :model-value="modelValue"
      :label="field.fieldLabel"
      :error-messages="error ? [error] : []"
      color="primary"
      density="comfortable"
      @update:model-value="update"
    >
      <v-radio
        v-for="option in normalizedOptions"
        :key="String(option.value)"
        :label="option.label"
        :value="option.value"
      />
    </v-radio-group>

    <v-select
      v-else-if="field.fieldType === 'select'"
      :model-value="modelValue"
      :items="normalizedOptions"
      item-title="label"
      item-value="value"
      :label="field.fieldLabel"
      :error-messages="error ? [error] : []"
      :required="field.required"
      prepend-inner-icon="mdi-format-list-bulleted"
      color="primary"
      bg-color="#fbfcff"
      @update:model-value="update"
    />

    <v-checkbox
      v-else-if="field.fieldType === 'checkbox'"
      :model-value="Boolean(modelValue)"
      :label="field.fieldLabel"
      :error-messages="error ? [error] : []"
      color="primary"
      density="comfortable"
      @update:model-value="update"
    />

    <v-textarea
      v-else-if="field.fieldType === 'textarea'"
      :model-value="modelValue"
      :label="field.fieldLabel"
      :error-messages="error ? [error] : []"
      :required="field.required"
      rows="4"
      auto-grow
      prepend-inner-icon="mdi-text-box-outline"
      color="primary"
      bg-color="#fbfcff"
      @update:model-value="update"
    />

    <v-file-input
      v-else-if="field.fieldType === 'file'"
      :label="field.fieldLabel"
      :error-messages="error ? [error] : []"
      prepend-icon="mdi-paperclip"
      density="comfortable"
      variant="outlined"
      color="primary"
      bg-color="#fbfcff"
      @update:model-value="updateFile"
    />

    <v-text-field
      v-else
      :model-value="modelValue"
      :label="field.fieldLabel"
      :type="inputType"
      :error-messages="error ? [error] : []"
      :required="field.required"
      :prepend-inner-icon="fieldIcon"
      color="primary"
      bg-color="#fbfcff"
      @update:model-value="update"
    />
  </div>
</template>

<script setup lang="ts">
import ChoiceCard from './ChoiceCard.vue';
import CompanyAutocomplete from './CompanyAutocomplete.vue';
import type { FieldOption, ServiceField } from '~/types/api';

const props = defineProps<{
  field: ServiceField;
  modelValue: unknown;
  error?: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: unknown];
  'fill-fields': [value: Record<string, unknown>];
}>();

const isChoiceCard = computed(() => props.field.fieldType === 'choice_card');
const isCompanyAutocomplete = computed(() => {
  const name = props.field.fieldName.toLowerCase();
  const label = props.field.fieldLabel.toLowerCase();
  return (
    props.field.fieldType === 'company_search' ||
    ['company_name', 'siren', 'raison_sociale'].includes(name) ||
    label.includes('siren') ||
    label.includes('société') ||
    label.includes('societe') ||
    label.includes('raison sociale') ||
    label.includes('dénomination') ||
    label.includes('denomination')
  );
});
const companyHint = computed(() =>
  props.field.fieldType === 'company_search' || props.field.fieldName.toLowerCase().includes('company')
    ? 'Recherchez une entreprise à partir de 2 caractères. Les champs restent modifiables.'
    : '',
);
const inputType = computed(() => (props.field.fieldType === 'number' ? 'number' : props.field.fieldType));
const fieldIcon = computed(() => {
  const typeIcons: Record<string, string> = {
    email: 'mdi-email-outline',
    number: 'mdi-numeric',
    date: 'mdi-calendar-outline',
  };

  const nameIcons: Record<string, string> = {
    firstname: 'mdi-account-outline',
    lastname: 'mdi-account-outline',
    phone: 'mdi-phone-outline',
    siren: 'mdi-identifier',
    share_capital: 'mdi-cash-multiple',
    capital: 'mdi-cash-multiple',
    company_name: 'mdi-domain',
    city: 'mdi-map-marker-outline',
  };

  return nameIcons[props.field.fieldName] ?? typeIcons[props.field.fieldType] ?? 'mdi-form-textbox';
});

const normalizedOptions = computed(() =>
  (props.field.options ?? []).map((option: FieldOption) => {
    if (typeof option === 'string') {
      return { label: option, value: option };
    }

    return {
      label: option.label,
      value: option.value,
      description: option.description,
      icon: option.icon,
      badge: option.badge,
    };
  }),
);

const update = (value: unknown) => {
  emit('update:modelValue', value);
};

const updateFile = (value: File | File[] | null) => {
  const files = Array.isArray(value) ? value : value ? [value] : [];
  emit(
    'update:modelValue',
    files.map((file) => ({ name: file.name, size: file.size, type: file.type })),
  );
};
</script>

<style scoped>
.dynamic-field {
  min-width: 0;
}

.field-label {
  display: flex;
  gap: 4px;
  margin-bottom: 10px;
  color: #38464a;
  font-size: 14px;
  font-weight: 700;
}

.required,
.field-error {
  color: #b42318;
}

.field-error {
  margin: 8px 0 0;
  font-size: 12px;
}

.choice-grid {
  display: grid;
  gap: 12px;
  align-items: stretch;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

@media (max-width: 980px) {
  .choice-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .choice-grid {
    grid-template-columns: 1fr;
  }
}
</style>
