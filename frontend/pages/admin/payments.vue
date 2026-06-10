<template>
  <div>
    <h1 class="text-h4 font-weight-bold mb-6">Paiements</h1>

    <AdminFiltersBar
      v-model="filterValues"
      v-model:search="filters.search"
      search-label="Référence, email ou session Stripe"
      :filters="filterConfigs"
      :result-count="admin.paymentsPagination.total"
      :loading="admin.paymentsLoading"
      @reset="resetFilters"
    >
      <template v-if="filters.datePreset === 'custom'">
        <v-text-field
          v-model="filters.dateFrom"
          class="date-filter"
          label="Du"
          type="date"
          variant="outlined"
          density="compact"
          hide-details
        />
        <v-text-field
          v-model="filters.dateTo"
          class="date-filter"
          label="Au"
          type="date"
          variant="outlined"
          density="compact"
          hide-details
        />
      </template>
    </AdminFiltersBar>

    <v-card class="soft-panel">
      <v-table v-if="admin.payments.length">
        <thead>
          <tr>
            <th>Dossier</th>
            <th>Client</th>
            <th>Montant</th>
            <th>Statut</th>
            <th>Stripe session</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="payment in admin.payments" :key="payment.id">
            <td>{{ payment.request?.reference }}</td>
            <td>{{ payment.request?.user?.email }}</td>
            <td>{{ payment.amount }} €</td>
            <td><v-chip size="small" color="primary" variant="tonal">{{ payment.status }}</v-chip></td>
            <td>{{ payment.stripeSessionId }}</td>
            <td>
              <v-tooltip text="Voir détails" location="top">
                <template #activator="{ props }">
                  <v-btn v-bind="props" size="small" icon="mdi-eye-outline" variant="text" @click="selectedPayment = payment" />
                </template>
              </v-tooltip>
            </td>
          </tr>
        </tbody>
      </v-table>

      <div v-else class="admin-empty-state">
        <v-icon icon="mdi-filter-search-outline" size="34" />
        <p>Aucun résultat ne correspond aux filtres sélectionnés.</p>
      </div>
    </v-card>

    <div v-if="admin.paymentsPagination.totalPages > 1" class="admin-pagination">
      <v-pagination
        v-model="filters.page"
        :length="admin.paymentsPagination.totalPages"
        rounded="circle"
        density="comfortable"
      />
    </div>

    <v-dialog v-model="detailsOpen" max-width="680">
      <v-card rounded="lg">
        <v-card-title class="d-flex align-center">
          Détails paiement
          <v-spacer />
          <v-btn icon variant="text" @click="selectedPayment = null"><v-icon icon="mdi-close" /></v-btn>
        </v-card-title>
        <v-card-text v-if="selectedPayment">
          <v-list density="compact">
            <v-list-item title="Montant" :subtitle="`${selectedPayment.amount} EUR`" />
            <v-list-item title="Devise" subtitle="EUR" />
            <v-list-item title="Statut" :subtitle="selectedPayment.status" />
            <v-list-item title="Référence Stripe" :subtitle="selectedPayment.stripeSessionId || '-'" />
            <v-list-item title="Client" :subtitle="selectedPayment.request?.user?.email || selectedPayment.request?.customerEmail || '-'" />
            <v-list-item title="Demande liée" :subtitle="selectedPayment.request?.reference || '-'" />
            <v-list-item title="Date paiement" :subtitle="formatDate(selectedPayment.paymentDate)" />
          </v-list>
        </v-card-text>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup lang="ts">
import AdminFiltersBar from '~/components/admin/AdminFiltersBar.vue';

definePageMeta({ layout: 'admin', middleware: 'admin' });

const admin = useAdminStore();
const services = useServicesStore();
await services.fetchAll(true);
const route = useRoute();

const filters = reactive({
  search: '',
  status: 'all',
  serviceId: 'all' as string | number,
  datePreset: 'all',
  dateFrom: '',
  dateTo: '',
  page: 1,
  limit: 20,
});

if (typeof route.query.status === 'string') filters.status = route.query.status;
if (typeof route.query.serviceId === 'string') filters.serviceId = Number(route.query.serviceId) || route.query.serviceId;
if (typeof route.query.search === 'string') filters.search = route.query.search;
if (typeof route.query.dateFrom === 'string') {
  filters.datePreset = 'custom';
  filters.dateFrom = route.query.dateFrom;
}
if (typeof route.query.dateTo === 'string') {
  filters.datePreset = 'custom';
  filters.dateTo = route.query.dateTo;
}
const statusFilterItems = [
  { title: 'Tous', value: 'all' },
  { title: 'pending', value: 'pending' },
  { title: 'paid', value: 'paid' },
  { title: 'failed', value: 'failed' },
  { title: 'cancelled', value: 'cancelled' },
];
const serviceFilterItems = computed(() => [
  { title: 'Tous les services', value: 'all' },
  ...services.services.map((service) => ({ title: service.title, value: service.id })),
]);
const datePresetItems = [
  { title: 'Toutes les dates', value: 'all' },
  { title: 'Aujourd’hui', value: 'today' },
  { title: 'Cette semaine', value: 'week' },
  { title: 'Ce mois', value: 'month' },
  { title: 'Période personnalisée', value: 'custom' },
];
const filterConfigs = computed(() => [
  { key: 'status', label: 'Statut paiement', items: statusFilterItems },
  { key: 'serviceId', label: 'Service', items: serviceFilterItems.value },
  { key: 'datePreset', label: 'Date', items: datePresetItems },
]);
const filterValues = computed({
  get: () => ({
    status: filters.status,
    serviceId: filters.serviceId,
    datePreset: filters.datePreset,
  }),
  set: (value) => {
    filters.status = String(value.status ?? 'all');
    filters.serviceId = value.serviceId ?? 'all';
    filters.datePreset = String(value.datePreset ?? 'all');
  },
});

const queryWithDates = computed(() => {
  return {
    search: filters.search,
    status: filters.status,
    serviceId: filters.serviceId,
    page: filters.page,
    limit: filters.limit,
    ...dateRangeFromPreset(filters.datePreset),
  };
});

const fetchPayments = () => admin.fetchPayments(queryWithDates.value);
await fetchPayments();

watch(
  () => [filters.search, filters.status, filters.serviceId, filters.datePreset, filters.dateFrom, filters.dateTo],
  () => {
    filters.page = 1;
    void fetchPayments();
  },
);

watch(
  () => filters.page,
  () => {
    void fetchPayments();
  },
);

const resetFilters = () => {
  Object.assign(filters, {
    search: '',
    status: 'all',
    serviceId: 'all',
    datePreset: 'all',
    dateFrom: '',
    dateTo: '',
    page: 1,
    limit: 20,
  });
};

const selectedPayment = ref<typeof admin.payments[number] | null>(null);
const detailsOpen = computed({
  get: () => Boolean(selectedPayment.value),
  set: (value) => {
    if (!value) selectedPayment.value = null;
  },
});
const formatDate = (value?: string) => (value ? new Date(value).toLocaleString('fr-FR') : '-');

function formatDateOnly(value: Date) {
  return value.toISOString().slice(0, 10);
}

function dateRangeFromPreset(preset: string) {
  if (preset === 'custom') {
    return { dateFrom: filters.dateFrom, dateTo: filters.dateTo };
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (preset === 'today') {
    return { dateFrom: formatDateOnly(today), dateTo: formatDateOnly(today) };
  }

  if (preset === 'week') {
    const day = today.getDay() || 7;
    const start = new Date(today);
    start.setDate(today.getDate() - day + 1);
    return { dateFrom: formatDateOnly(start), dateTo: formatDateOnly(today) };
  }

  if (preset === 'month') {
    return { dateFrom: formatDateOnly(new Date(today.getFullYear(), today.getMonth(), 1)), dateTo: formatDateOnly(today) };
  }

  return { dateFrom: '', dateTo: '' };
}
</script>

<style scoped>
.date-filter {
  min-width: 160px;
}

.admin-empty-state {
  display: grid;
  gap: 10px;
  min-height: 220px;
  color: #38464a;
  place-items: center;
  text-align: center;
}

.admin-empty-state p {
  margin: 0;
  font-weight: 800;
}

.admin-pagination {
  display: flex;
  justify-content: center;
  margin-top: 18px;
}
</style>
