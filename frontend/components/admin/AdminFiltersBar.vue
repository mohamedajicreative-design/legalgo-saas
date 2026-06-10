<template>
  <v-card class="admin-filters-bar" elevation="0">
    <div class="filters-row" :style="filtersRowStyle">
      <v-text-field
        v-model="localSearch"
        class="filter-search"
        :label="searchLabel"
        prepend-inner-icon="mdi-magnify"
        variant="outlined"
        density="compact"
        color="primary"
        hide-details
        clearable
      />

      <v-select
        v-for="filter in filters"
        :key="filter.key"
        :model-value="modelValue[filter.key] ?? 'all'"
        class="filter-select"
        :items="filter.items"
        :label="filter.label"
        item-title="title"
        item-value="value"
        variant="outlined"
        density="compact"
        color="primary"
        hide-details
        @update:model-value="updateFilter(filter.key, $event)"
      />

      <slot />

      <v-btn class="reset-btn" variant="text" color="primary" icon @click="$emit('reset')">
        <v-icon icon="mdi-filter-remove-outline" />
        <v-tooltip activator="parent" location="top" text="Réinitialiser" />
      </v-btn>
    </div>

    <div class="filters-footer">
      <span>{{ resultCount }} résultat{{ resultCount > 1 ? 's' : '' }}</span>
      <v-progress-circular v-if="loading" indeterminate color="primary" size="18" width="2" />
    </div>
  </v-card>
</template>

<script setup lang="ts">
type FilterItem = {
  title: string;
  value: string | number;
};

type FilterConfig = {
  key: string;
  label: string;
  items: FilterItem[];
};

const props = withDefaults(
  defineProps<{
    search?: string;
    searchLabel?: string;
    filters?: FilterConfig[];
    modelValue: Record<string, string | number | null | undefined>;
    resultCount?: number;
    loading?: boolean;
  }>(),
  {
    search: '',
    searchLabel: 'Rechercher',
    filters: () => [],
    resultCount: 0,
    loading: false,
  },
);

const emit = defineEmits<{
  'update:search': [value: string];
  'update:modelValue': [value: Record<string, string | number | null | undefined>];
  reset: [];
}>();

const localSearch = ref(props.search);
let searchTimer: ReturnType<typeof setTimeout> | undefined;

watch(
  () => props.search,
  (value) => {
    localSearch.value = value ?? '';
  },
);

watch(localSearch, (value) => {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    emit('update:search', value ?? '');
  }, 300);
});

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
});

const updateFilter = (key: string, value: string | number | null) => {
  emit('update:modelValue', {
    ...props.modelValue,
    [key]: value,
  });
};

const filtersRowStyle = computed(() => ({
  '--filters-count': String(Math.max(props.filters.length, 1)),
}));
</script>

<style scoped>
.admin-filters-bar {
  display: grid;
  gap: 14px;
  margin-bottom: 18px;
  padding: 14px;
  background: #ffffff;
  border: 1px solid #e0e4eb;
  border-radius: 16px;
  box-shadow: 0 16px 42px rgba(56, 70, 74, 0.07);
}

.filters-row {
  display: grid;
  gap: 10px;
  align-items: center;
  grid-template-columns: minmax(320px, 1.6fr) repeat(var(--filters-count, 3), minmax(150px, 0.72fr)) 44px;
}

.filter-search,
.filter-select {
  min-width: 0;
}

.reset-btn {
  justify-self: end;
  width: 40px;
  min-width: 40px;
  height: 40px;
  min-height: 40px;
}

.filters-footer {
  display: flex;
  min-height: 22px;
  align-items: center;
  justify-content: space-between;
  color: #38464a;
  font-size: 13px;
  font-weight: 800;
}

@media (max-width: 1100px) {
  .filters-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .filter-search {
    grid-column: 1 / -1;
  }

  .reset-btn {
    justify-self: end;
  }
}

@media (max-width: 620px) {
  .filters-row {
    grid-template-columns: 1fr;
  }

  .reset-btn {
    justify-self: stretch;
  }
}
</style>
