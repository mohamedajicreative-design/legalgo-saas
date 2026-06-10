<template>
  <div class="company-search">
    <v-autocomplete
      v-model="selectedCompany"
      v-model:search="search"
      :items="companies"
      :loading="loading"
      :label="label"
      :error-messages="error ? [error] : []"
      item-title="name"
      return-object
      hide-no-data
      clearable
      density="comfortable"
      variant="outlined"
      color="primary"
      bg-color="#fbfcff"
      prepend-inner-icon="mdi-domain-search-outline"
      no-filter
      @update:model-value="selectCompany"
      @blur="$emit('blur')"
    >
      <template #item="{ props: itemProps, item }">
        <v-list-item v-bind="itemProps" class="company-result">
          <template #prepend>
            <v-avatar color="primary" variant="tonal" size="36">
              <v-icon icon="mdi-domain" />
            </v-avatar>
          </template>
          <v-list-item-subtitle>
            SIREN {{ item.raw.siren }}
            <span v-if="item.raw.legalForm"> · {{ item.raw.legalForm }}</span>
          </v-list-item-subtitle>
        </v-list-item>
      </template>

      <template #append-inner>
        <v-progress-circular v-if="loading" indeterminate size="18" width="2" color="primary" />
      </template>
    </v-autocomplete>

    <p class="company-hint">
      Recherchez une entreprise à partir de 3 caractères pour préremplir SIREN, capital et forme juridique.
    </p>
  </div>
</template>

<script setup lang="ts">
import { legalGoApi } from '~/services/api';
import type { CompanySearchResult } from '~/types/api';

const props = defineProps<{
  modelValue: unknown;
  label: string;
  error?: string;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
  'fill-fields': [value: Record<string, unknown>];
  blur: [];
}>();

const search = ref(String(props.modelValue ?? ''));
const companies = ref<CompanySearchResult[]>([]);
const selectedCompany = ref<CompanySearchResult | null>(null);
const loading = ref(false);
let debounce: ReturnType<typeof setTimeout> | undefined;

watch(
  () => props.modelValue,
  (value) => {
    if (String(value ?? '') !== search.value) {
      search.value = String(value ?? '');
    }
  },
);

watch(search, (value) => {
  emit('update:modelValue', value ?? '');

  if (debounce) {
    clearTimeout(debounce);
  }

  debounce = setTimeout(() => {
    void searchCompanies(value ?? '');
  }, 320);
});

async function searchCompanies(value: string) {
  const query = value.trim();
  if (query.length < 3) {
    companies.value = [];
    return;
  }

  loading.value = true;
  try {
    companies.value = await legalGoApi().searchCompanies(query);
  } finally {
    loading.value = false;
  }
}

function selectCompany(company: CompanySearchResult | null) {
  if (!company) {
    return;
  }

  selectedCompany.value = company;
  search.value = company.name;
  emit('update:modelValue', company.name);
  emit('fill-fields', {
    company_name: company.name,
    siren: company.siren,
    share_capital: company.capital,
    capital: company.capital,
    current_legal_form: company.legalForm,
    legal_form: company.legalForm,
    company_address: company.address,
  });
}
</script>

<style scoped>
.company-search {
  min-width: 0;
}

.company-hint {
  margin: -8px 0 0;
  color: #667085;
  font-size: 12px;
  line-height: 1.45;
}

.company-result {
  min-height: 64px;
}
</style>
