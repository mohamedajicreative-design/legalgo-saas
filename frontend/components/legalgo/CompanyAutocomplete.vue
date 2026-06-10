<template>
  <div ref="root" class="company-autocomplete">
    <v-text-field
      :model-value="search"
      :label="label"
      :error-messages="error ? [error] : []"
      :loading="loading"
      :prepend-inner-icon="icon"
      color="primary"
      bg-color="#fbfcff"
      autocomplete="off"
      @update:model-value="updateSearch"
      @focus="openIfReady"
      @blur="emit('blur')"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
      @keydown.enter.prevent="selectActive"
      @keydown.esc.prevent="close"
    >
      <template #append-inner>
        <v-progress-circular v-if="loading" indeterminate size="18" width="2" color="primary" />
      </template>
    </v-text-field>

    <div v-if="opened" class="company-dropdown">
      <button
        v-for="(company, index) in companies"
        :key="company.siren"
        type="button"
        class="company-option"
        :class="{ active: index === activeIndex }"
        @mousedown.prevent="selectCompany(company)"
      >
        <span class="company-avatar">
          <v-icon icon="mdi-domain" size="20" />
        </span>
        <span class="company-copy">
          <strong>{{ company.name }}</strong>
          <small>
            SIREN {{ company.siren }}
            <template v-if="company.legalForm"> · {{ company.legalForm }}</template>
          </small>
          <em v-if="company.address">{{ company.address }}</em>
        </span>
      </button>

      <div v-if="!loading && !companies.length && search.trim().length >= minChars" class="company-empty">
        Aucune suggestion trouvée. Vous pouvez continuer la saisie manuellement.
      </div>

      <div v-if="networkError" class="company-empty error">
        Suggestions indisponibles pour le moment.
      </div>
    </div>

    <p v-if="hint" class="company-hint">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
import { legalGoApi } from '~/services/api';
import type { CompanySearchResult } from '~/types/api';

const props = withDefaults(
  defineProps<{
    modelValue: unknown;
    label: string;
    error?: string;
    icon?: string;
    hint?: string;
    minChars?: number;
  }>(),
  {
    icon: 'mdi-domain-search-outline',
    hint: '',
    minChars: 2,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
  'fill-fields': [value: Record<string, unknown>];
  blur: [];
}>();

const root = ref<HTMLElement | null>(null);
const search = ref(String(props.modelValue ?? ''));
const companies = ref<CompanySearchResult[]>([]);
const opened = ref(false);
const loading = ref(false);
const networkError = ref(false);
const activeIndex = ref(0);
const cache = new Map<string, CompanySearchResult[]>();
let debounce: ReturnType<typeof setTimeout> | undefined;
let controller: AbortController | undefined;

watch(
  () => props.modelValue,
  (value) => {
    const next = String(value ?? '');
    if (next !== search.value) {
      search.value = next;
    }
  },
);

onMounted(() => {
  document.addEventListener('mousedown', onOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onOutside);
  controller?.abort();
  if (debounce) clearTimeout(debounce);
});

function updateSearch(value: unknown) {
  const next = String(value ?? '');
  search.value = next;
  emit('update:modelValue', next);
  networkError.value = false;

  if (debounce) clearTimeout(debounce);
  if (next.trim().length < props.minChars) {
    companies.value = [];
    opened.value = false;
    return;
  }

  opened.value = true;
  debounce = setTimeout(() => {
    void searchCompanies(next);
  }, 300);
}

async function searchCompanies(value: string) {
  const query = value.trim();
  if (query.length < props.minChars) return;

  const key = query.toLowerCase();
  if (cache.has(key)) {
    companies.value = cache.get(key) ?? [];
    activeIndex.value = 0;
    opened.value = true;
    return;
  }

  controller?.abort();
  controller = new AbortController();
  loading.value = true;
  try {
    const results = (await legalGoApi().searchCompanies(query, controller.signal)).slice(0, 8);
    cache.set(key, results);
    companies.value = results;
    activeIndex.value = 0;
    opened.value = true;
  } catch {
    if (!controller.signal.aborted) {
      networkError.value = true;
      companies.value = [];
    }
  } finally {
    if (!controller.signal.aborted) {
      loading.value = false;
    }
  }
}

function selectCompany(company: CompanySearchResult) {
  search.value = company.name;
  opened.value = false;
  emit('update:modelValue', company.name);
  emit('fill-fields', {
    company_name: company.name,
    raison_sociale: company.name,
    siren: company.siren,
    legal_form: company.legalForm,
    vat_number: company.vatNumber,
    address: company.address,
    company_address: company.address,
  });
}

function openIfReady() {
  if (search.value.trim().length >= props.minChars) {
    opened.value = true;
  }
}

function close() {
  opened.value = false;
}

function move(direction: number) {
  if (!opened.value || !companies.value.length) return;
  activeIndex.value = (activeIndex.value + direction + companies.value.length) % companies.value.length;
}

function selectActive() {
  const company = companies.value[activeIndex.value];
  if (company) selectCompany(company);
}

function onOutside(event: MouseEvent) {
  if (!root.value?.contains(event.target as Node)) {
    opened.value = false;
  }
}
</script>

<style scoped>
.company-autocomplete {
  position: relative;
  min-width: 0;
}

.company-dropdown {
  position: absolute;
  z-index: 20;
  right: 0;
  left: 0;
  display: grid;
  gap: 6px;
  max-height: 340px;
  padding: 8px;
  margin-top: -10px;
  overflow: auto;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid #e0e4eb;
  border-radius: 8px;
  box-shadow: 0 24px 56px rgba(56, 70, 74, 0.16);
  backdrop-filter: blur(12px);
}

.company-option {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr);
  gap: 12px;
  width: 100%;
  padding: 10px;
  color: #38464a;
  text-align: left;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 8px;
  cursor: pointer;
}

.company-option:hover,
.company-option.active {
  background: #f6f7ff;
  border-color: rgba(69, 82, 198, 0.18);
}

.company-avatar {
  display: grid;
  width: 40px;
  height: 40px;
  color: #4552c6;
  place-items: center;
  background: #eef0ff;
  border-radius: 999px;
}

.company-copy {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.company-copy strong {
  overflow: hidden;
  color: #38464a;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.company-copy small,
.company-copy em,
.company-hint,
.company-empty {
  color: #667085;
  font-size: 12px;
  line-height: 1.45;
}

.company-copy em {
  overflow: hidden;
  font-style: normal;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.company-hint {
  margin: -8px 0 0;
}

.company-empty {
  padding: 12px;
}

.company-empty.error {
  color: #b42318;
}
</style>
