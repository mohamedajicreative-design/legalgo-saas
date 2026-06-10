<template>
  <div>
    <h1 class="text-h4 font-weight-bold mb-6">Demandes clients</h1>

    <AdminFiltersBar
      v-model="filterValues"
      v-model:search="filters.search"
      search-label="Référence, email ou nom client"
      :filters="filterConfigs"
      :result-count="requests.adminPagination.total"
      :loading="requests.loading"
      @reset="resetFilters"
    />

    <v-card class="soft-panel">
      <v-table v-if="requests.requests.length">
        <thead>
          <tr>
            <th>Référence</th>
            <th>Client</th>
            <th>Service</th>
            <th>Pack</th>
            <th>Option / Abonnement</th>
            <th>Statut</th>
            <th>Paiement</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="request in requests.requests" :key="request.id">
            <td>{{ request.reference }}</td>
            <td>{{ request.user?.email }}</td>
            <td>
              <div class="font-weight-bold">{{ request.service?.title }}</div>
              <div v-if="request.domiciliationSubscription" class="text-caption text-primary">
                Option : {{ domiciliationOptionLabel(request) }}
              </div>
            </td>
            <td>{{ request.pack?.title }}</td>
            <td>
              <v-chip v-if="request.domiciliationSubscription" size="small" color="primary" variant="tonal">
                {{ domiciliationOptionLabel(request) }}
              </v-chip>
              <span v-else class="text-medium-emphasis">-</span>
            </td>
            <td>
              <v-select
                :model-value="request.status"
                :items="statusOptions"
                item-title="label"
                item-value="value"
                density="compact"
                hide-details
                variant="outlined"
                style="min-width: 190px"
                @update:model-value="updateStatus(request, String($event))"
              />
            </td>
            <td><v-chip size="small" color="primary" variant="tonal">{{ request.paymentStatus }}</v-chip></td>
            <td>
              <v-tooltip text="Voir détails" location="top">
                <template #activator="{ props }">
                  <v-btn v-bind="props" size="small" icon="mdi-eye-outline" variant="text" @click="selectedRequest = request" />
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

    <div v-if="requests.adminPagination.totalPages > 1" class="admin-pagination">
      <v-pagination
        v-model="filters.page"
        :length="requests.adminPagination.totalPages"
        rounded="circle"
        density="comfortable"
      />
    </div>

    <v-dialog v-model="detailsOpen" max-width="920" scrollable>
      <v-card rounded="lg">
        <v-card-title class="d-flex align-center">
          Demande {{ selectedRequest?.reference }}
          <v-spacer />
          <v-btn icon variant="text" @click="selectedRequest = null"><v-icon icon="mdi-close" /></v-btn>
        </v-card-title>
        <v-card-text v-if="selectedRequest">
          <v-row>
            <v-col cols="12" md="6">
              <v-list density="compact">
                <v-list-item title="Référence" :subtitle="selectedRequest.reference" />
                <v-list-item title="Client" :subtitle="selectedRequest.user?.email || selectedRequest.customerEmail || '-'" />
                <v-list-item title="Service" :subtitle="selectedRequest.service?.title || '-'" />
                <v-list-item title="Pack" :subtitle="selectedRequest.pack?.title || '-'" />
                <v-list-item title="Option / Abonnement" :subtitle="domiciliationOptionLabel(selectedRequest)" />
                <v-list-item title="Paiement" :subtitle="selectedRequest.paymentStatus" />
              </v-list>
            </v-col>
            <v-col cols="12" md="6">
              <h3 class="text-subtitle-1 font-weight-bold mb-3">Historique statut</h3>
              <v-timeline density="compact" side="end">
                <v-timeline-item
                  v-for="history in selectedRequest.statusHistory || []"
                  :key="history.id"
                  dot-color="primary"
                  size="small"
                >
                  <strong>{{ history.newStatus }}</strong>
                  <div class="text-caption">{{ formatDate(history.createdAt) }}</div>
                </v-timeline-item>
              </v-timeline>
            </v-col>
          </v-row>

          <v-card class="paid-services-card mt-6" variant="outlined">
            <v-card-title class="text-subtitle-1 font-weight-bold">Services payés</v-card-title>
            <v-card-text>
              <div class="paid-service-line">
                <span>{{ selectedRequest.service?.title || 'Service juridique' }} - {{ selectedRequest.pack?.title || 'Pack' }}</span>
                <strong>{{ formatCurrency(mainServiceAmount(selectedRequest)) }}</strong>
              </div>
              <div v-if="selectedRequest.domiciliationSubscription" class="paid-service-line">
                <span>{{ domiciliationOptionLabel(selectedRequest) }}</span>
                <strong>{{ formatCurrency(subscriptionAmount(selectedRequest)) }}</strong>
              </div>
              <v-divider class="my-3" />
              <div class="paid-service-line total">
                <span>Total payé</span>
                <strong>{{ formatCurrency(requestPaidTotal(selectedRequest)) }}</strong>
              </div>
            </v-card-text>
          </v-card>

          <h3 class="text-subtitle-1 font-weight-bold mt-6 mb-3">Réponses du formulaire</h3>
          <v-table density="compact">
            <tbody>
              <tr v-for="answer in selectedRequest.answers || []" :key="answer.id">
                <td>{{ formatFieldLabel(answer.fieldName) }}</td>
                <td>{{ formatAnswer(answer.fieldValue, answer.fieldName) }}</td>
              </tr>
              <tr v-if="!selectedRequest.answers?.length"><td colspan="2">Aucune réponse.</td></tr>
            </tbody>
          </v-table>

          <DocumentsPanel
            class="mt-6"
            admin
            :request-id="selectedRequest.id"
            :service-id="selectedRequest.service?.id"
            :required-documents="selectedRequest.service?.requiredDocuments"
            :documents="selectedRequest.documents"
            @updated="selectedRequest.documents = $event"
          />
        </v-card-text>
      </v-card>
    </v-dialog>

    <ConfirmDialog
      :model-value="confirmDialog.open.value"
      :title="confirmDialog.options.title"
      :message="confirmDialog.options.message"
      :confirm-text="confirmDialog.options.confirmText"
      :cancel-text="confirmDialog.options.cancelText"
      @confirm="confirmDialog.answer(true)"
      @cancel="confirmDialog.answer(false)"
    />
  </div>
</template>

<script setup lang="ts">
import AdminFiltersBar from '~/components/admin/AdminFiltersBar.vue';
import DocumentsPanel from '~/components/dashboard/DocumentsPanel.vue';

definePageMeta({ layout: 'admin', middleware: 'admin' });

const requests = useRequestsStore();
const services = useServicesStore();
await services.fetchAll(true);
const confirmDialog = useConfirmDialog();
const route = useRoute();

const filters = reactive({
  search: '',
  serviceId: 'all' as string | number,
  status: 'all',
  paymentStatus: 'all',
  page: 1,
  limit: 20,
});

if (typeof route.query.status === 'string') filters.status = route.query.status;
if (typeof route.query.paymentStatus === 'string') filters.paymentStatus = route.query.paymentStatus;
if (typeof route.query.serviceId === 'string') filters.serviceId = Number(route.query.serviceId) || route.query.serviceId;
if (typeof route.query.search === 'string') filters.search = route.query.search;

const statusOptions = [
  { title: 'Paiement en attente', label: 'Paiement en attente', value: 'pending_payment' },
  { title: 'En cours de traitement', label: 'En cours de traitement', value: 'processing' },
  { title: 'Terminé', label: 'Terminé', value: 'completed' },
  { title: 'Rejeté', label: 'Rejeté', value: 'rejected' },
  { title: 'Annulé', label: 'Annulé', value: 'cancelled' },
];
const paymentStatusOptions = [
  { title: 'Tous', value: 'all' },
  { title: 'pending', value: 'pending' },
  { title: 'paid', value: 'paid' },
  { title: 'failed', value: 'failed' },
  { title: 'cancelled', value: 'cancelled' },
];
const requestStatusFilterOptions = [
  { title: 'Tous', value: 'all' },
  ...statusOptions.map((status) => ({ title: status.value, value: status.value })),
];
const serviceFilterOptions = computed(() => [
  { title: 'Tous les services', value: 'all' },
  ...services.services.map((service) => ({ title: service.title, value: service.id })),
]);
const filterConfigs = computed(() => [
  { key: 'serviceId', label: 'Service', items: serviceFilterOptions.value },
  { key: 'status', label: 'Statut demande', items: requestStatusFilterOptions },
  { key: 'paymentStatus', label: 'Statut paiement', items: paymentStatusOptions },
]);
const filterValues = computed({
  get: () => ({
    serviceId: filters.serviceId,
    status: filters.status,
    paymentStatus: filters.paymentStatus,
  }),
  set: (value) => {
    filters.serviceId = value.serviceId ?? 'all';
    filters.status = String(value.status ?? 'all');
    filters.paymentStatus = String(value.paymentStatus ?? 'all');
  },
});

const fetchRequests = () => requests.fetchAdmin(filters);
await fetchRequests();

watch(
  () => [filters.search, filters.serviceId, filters.status, filters.paymentStatus],
  () => {
    filters.page = 1;
    void fetchRequests();
  },
);

watch(
  () => filters.page,
  () => {
    void fetchRequests();
  },
);

const resetFilters = () => {
  Object.assign(filters, {
    search: '',
    serviceId: 'all',
    status: 'all',
    paymentStatus: 'all',
    page: 1,
    limit: 20,
  });
};

const selectedRequest = ref<typeof requests.requests[number] | null>(null);
const detailsOpen = computed({
  get: () => Boolean(selectedRequest.value),
  set: (value) => {
    if (!value) selectedRequest.value = null;
  },
});

const updateStatus = async (request: typeof requests.requests[number], status: string) => {
  if (request.status === status) return;
  const ok = await confirmDialog.confirm({
    title: 'Confirmer le changement de statut',
    message: `Confirmez-vous le changement de statut de cette demande ? Nouveau statut : "${statusLabel(status)}".`,
    confirmText: 'Confirmer',
    cancelText: 'Annuler',
  });
  if (!ok) {
    await requests.fetchAdmin();
    return;
  }
  const updated = await requests.updateAdminStatus(request.id, status);
  if (selectedRequest.value?.id === request.id) selectedRequest.value = updated;
};

const statusLabel = (status: string) =>
  statusOptions.find((option) => option.value === status)?.label ?? status;

const formatDate = (value?: string) => (value ? new Date(value).toLocaleString('fr-FR') : '-');
const formatCurrency = (value?: string | number | null) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(Number(value ?? 0));
const domiciliationOptionLabel = (request: typeof requests.requests[number]) => {
  const subscription = request.domiciliationSubscription;
  return subscription ? `Domiciliation LegalGo - ${subscription.plan?.title || subscription.formula}` : '-';
};
const mainServiceAmount = (request: typeof requests.requests[number]) => Number(request.pack?.price ?? request.totalPrice ?? 0);
const subscriptionAmount = (request: typeof requests.requests[number]) =>
  Number(
    request.domiciliationSubscription?.plan?.amount
      ?? request.domiciliationSubscription?.amount
      ?? request.domiciliationSubscription?.monthlyPrice
      ?? 0,
  );
const requestPaidTotal = (request: typeof requests.requests[number]) => {
  const paidPayment = request.payments?.find((payment) => payment.status === 'paid');
  return paidPayment?.amount ?? mainServiceAmount(request) + subscriptionAmount(request);
};
const formatAnswer = (value?: string | null, fieldName = '') => {
  if (!value) return '-';
  try {
    const parsed = JSON.parse(value);
    if (/(^|_)date$|deadline|created_at|updated_at/i.test(fieldName) && typeof parsed === 'string') {
      const date = new Date(parsed);
      if (!Number.isNaN(date.getTime())) return date.toLocaleDateString('fr-FR');
    }
    return Array.isArray(parsed) ? parsed.join(', ') : String(parsed);
  } catch {
    if (/(^|_)date$|deadline|created_at|updated_at/i.test(fieldName)) {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) return date.toLocaleDateString('fr-FR');
    }
    return value;
  }
};
</script>

<style scoped>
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

.paid-services-card {
  border-color: #e0e4eb;
}

.paid-service-line {
  display: flex;
  gap: 16px;
  justify-content: space-between;
  color: #38464a;
}

.paid-service-line.total {
  font-size: 1.05rem;
  font-weight: 800;
}
</style>
