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

    <v-alert v-if="successMessage" type="success" variant="tonal" class="mb-4" closable @click:close="successMessage = ''">
      {{ successMessage }}
    </v-alert>
    <v-alert v-if="errorMessage" type="error" variant="tonal" class="mb-4" closable @click:close="errorMessage = ''">
      {{ errorMessage }}
    </v-alert>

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
            </td>
            <td>{{ request.pack?.title }}</td>
            <td>
              <v-chip v-if="request.domiciliationSubscription" size="small" color="primary" variant="tonal">
                {{ domiciliationOptionLabel(request) }}
              </v-chip>
              <span v-else class="text-medium-emphasis">—</span>
            </td>
            <td>
              <v-chip size="small" :color="statusColor(request.status)" variant="tonal">
                {{ statusLabel(request.status) }}
              </v-chip>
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
                  <div v-if="history.reason" class="text-caption text-error">Motif : {{ history.reason }}</div>
                </v-timeline-item>
              </v-timeline>
            </v-col>
          </v-row>

          <v-card class="status-actions-card mt-4" variant="outlined">
            <v-card-text>
              <div v-if="isFinalStatus(selectedRequest.status)" class="final-status-box">
                <v-icon :icon="finalStatusIcon(selectedRequest.status)" :color="statusColor(selectedRequest.status)" size="32" />
                <div>
                  <h3>{{ finalStatusTitle(selectedRequest.status) }}</h3>
                  <p v-if="finalStatusReason(selectedRequest)" class="mb-0">
                    Motif : {{ finalStatusReason(selectedRequest) }}
                  </p>
                </div>
              </div>

              <div v-else class="status-actions-header">
                <div>
                  <p class="text-caption text-medium-emphasis mb-1">Gestion du dossier</p>
                  <v-chip size="small" :color="statusColor(selectedRequest.status)" variant="tonal">
                    {{ statusLabel(selectedRequest.status) }}
                  </v-chip>
                </div>
                <div class="status-actions-buttons">
                  <v-tooltip :text="completeDisabledReason(selectedRequest)" location="top" :disabled="canCompleteRequest(selectedRequest)">
                    <template #activator="{ props }">
                      <span v-bind="props" class="status-action-wrapper">
                        <v-btn
                          color="success"
                          variant="flat"
                          prepend-icon="mdi-check-circle-outline"
                          :disabled="!canCompleteRequest(selectedRequest)"
                          @click="completeRequest(selectedRequest)"
                        >
                          Terminer
                        </v-btn>
                      </span>
                    </template>
                  </v-tooltip>
                  <v-btn color="error" variant="tonal" prepend-icon="mdi-close-octagon-outline" @click="openReasonDialog(selectedRequest, 'rejected')">
                    Rejeter
                  </v-btn>
                  <v-btn color="red-darken-4" variant="tonal" prepend-icon="mdi-cancel" @click="openReasonDialog(selectedRequest, 'cancelled')">
                    Annuler
                  </v-btn>
                </div>
              </div>
            </v-card-text>
          </v-card>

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
            :request-status="selectedRequest.status"
            :required-documents="selectedRequest.service?.requiredDocuments"
            :documents="selectedRequest.documents"
            @updated="handleDocumentsUpdated"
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

    <v-dialog v-model="completeDialog.open" max-width="520">
      <v-card rounded="lg">
        <v-card-title>Terminer ce dossier ?</v-card-title>
        <v-card-text>
          <v-alert type="success" variant="tonal" density="compact">
            Cette action marquera le dossier comme terminé et notifiera le client.
          </v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="closeCompleteDialog">Annuler</v-btn>
          <v-btn color="success" :loading="completeDialog.loading" @click="confirmCompleteRequest">
            Terminer
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="reasonDialog.open" max-width="560">
      <v-card rounded="lg">
        <v-card-title>{{ reasonDialog.status === 'rejected' ? 'Motif du rejet' : 'Motif d’annulation' }}</v-card-title>
        <v-card-text>
          <v-alert type="warning" variant="tonal" density="compact" class="mb-4">
            Le motif est obligatoire pour {{ reasonDialog.status === 'rejected' ? 'rejeter' : 'annuler' }} un dossier.
          </v-alert>
          <v-textarea
            v-model="reasonDialog.reason"
            label="Motif obligatoire"
            variant="outlined"
            rows="4"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="closeReasonDialog">Annuler</v-btn>
          <v-btn color="primary" @click="confirmReasonStatus">Confirmer</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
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
const errorMessage = ref('');
const successMessage = ref('');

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
  { title: 'Documents demandés', label: 'Documents demandés', value: 'documents_requested' },
  { title: 'Documents reçus', label: 'Documents reçus', value: 'documents_received' },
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
  ...statusOptions.map((status) => ({ title: status.label, value: status.value })),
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
const reasonDialog = reactive({
  open: false,
  request: null as typeof requests.requests[number] | null,
  status: '' as 'rejected' | 'cancelled' | '',
  reason: '',
});
const completeDialog = reactive({
  open: false,
  request: null as typeof requests.requests[number] | null,
  loading: false,
});
const detailsOpen = computed({
  get: () => Boolean(selectedRequest.value),
  set: (value) => {
    if (!value) selectedRequest.value = null;
  },
});

const updateStatus = async (request: typeof requests.requests[number], status: string, reason?: string) => {
  if (request.status === status) return;
  errorMessage.value = '';
  successMessage.value = '';
  console.log('[AdminRequests] status click', { requestId: request.id, status, reason });

  try {
    console.log('[AdminRequests] PATCH /api/v1/admin/requests/:id/status payload', { status, reason });
    const updated = await requests.updateAdminStatus(request.id, status, reason);
    console.log('[AdminRequests] status response', updated);
    if (selectedRequest.value?.id === request.id) selectedRequest.value = updated;
    await fetchRequests();
    successMessage.value = 'Statut du dossier mis à jour.';
  } catch (err: any) {
    console.error('[AdminRequests] status error', err);
    errorMessage.value = err?.data?.message || 'Impossible de changer le statut du dossier.';
    await fetchRequests();
  }
};

const completeRequest = async (request: typeof requests.requests[number]) => {
  console.log('[AdminRequests] complete click', request);
  if (!canCompleteRequest(request)) {
    errorMessage.value = completeDisabledReason(request);
    return;
  }
  completeDialog.request = request;
  completeDialog.open = true;
};

const confirmCompleteRequest = async () => {
  if (!completeDialog.request) return;
  completeDialog.loading = true;
  try {
    await updateStatus(completeDialog.request, 'completed');
    closeCompleteDialog();
  } finally {
    completeDialog.loading = false;
  }
};

const closeCompleteDialog = () => {
  completeDialog.open = false;
  completeDialog.request = null;
};

const openReasonDialog = (request: typeof requests.requests[number], status: 'rejected' | 'cancelled') => {
  errorMessage.value = '';
  successMessage.value = '';
  reasonDialog.open = true;
  reasonDialog.request = request;
  reasonDialog.status = status;
  reasonDialog.reason = '';
};

const confirmReasonStatus = async () => {
  if (!reasonDialog.request || !reasonDialog.status) return;
  const reason = reasonDialog.reason.trim();
  if (!reason) {
    errorMessage.value = `Le motif est obligatoire pour ${reasonDialog.status === 'rejected' ? 'rejeter' : 'annuler'} un dossier.`;
    return;
  }

  const request = reasonDialog.request;
  const status = reasonDialog.status;
  closeReasonDialog();
  const ok = await confirmDialog.confirm({
    title: 'Confirmer le changement de statut ?',
    message: `Cette action modifiera l’état du dossier client. Nouveau statut : "${statusLabel(status)}".`,
    confirmText: 'Confirmer',
    cancelText: 'Annuler',
  });
  if (!ok) return;
  await updateStatus(request, status, reason);
};

const closeReasonDialog = () => {
  reasonDialog.open = false;
  reasonDialog.request = null;
  reasonDialog.status = '';
  reasonDialog.reason = '';
};

const statusLabel = (status: string) =>
  statusOptions.find((option) => option.value === status)?.label ?? status;

const statusColor = (status: string) =>
  ({
    pending_payment: 'warning',
    documents_requested: 'warning',
    documents_received: 'info',
    processing: 'deep-purple',
    completed: 'success',
    rejected: 'error',
    cancelled: 'red-darken-4',
  })[status] ?? 'primary';

const isFinalStatus = (status: string) => ['completed', 'rejected', 'cancelled'].includes(status);
const canCompleteRequest = (request: typeof requests.requests[number]) =>
  request.paymentStatus === 'paid' && allRequiredDocumentsValidated(request);
const completeDisabledReason = (request: typeof requests.requests[number]) =>
  canCompleteRequest(request)
    ? ''
    : 'Le paiement doit être validé et tous les documents obligatoires doivent être validés.';
const allRequiredDocumentsValidated = (request: typeof requests.requests[number]) => {
  const requiredDocuments = (request.service?.requiredDocuments ?? []).filter(
    (document) => document.active !== false && document.isRequired,
  );
  return requiredDocuments.every((requiredDocument) =>
    (request.documents ?? []).some(
      (document) =>
        String(document.serviceRequiredDocumentId) === String(requiredDocument.id) &&
        document.status === 'validated',
    ),
  );
};
const finalStatusTitle = (status: string) =>
  ({
    completed: 'Dossier terminé',
    rejected: 'Dossier rejeté',
    cancelled: 'Dossier annulé',
  })[status] ?? 'Dossier clôturé';
const finalStatusIcon = (status: string) =>
  ({
    completed: 'mdi-check-circle-outline',
    rejected: 'mdi-close-octagon-outline',
    cancelled: 'mdi-cancel',
  })[status] ?? 'mdi-lock-outline';
const finalStatusReason = (request: typeof requests.requests[number]) =>
  [...(request.statusHistory ?? [])]
    .reverse()
    .find((history) => history.newStatus === request.status && history.reason)?.reason;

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
const handleDocumentsUpdated = async (documents: any[]) => {
  if (selectedRequest.value) {
    selectedRequest.value.documents = documents;
    const selectedId = selectedRequest.value.id;
    await fetchRequests();
    selectedRequest.value = requests.requests.find((request) => request.id === selectedId) ?? selectedRequest.value;
  }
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

.status-actions-card {
  border-color: #e0e4eb;
  background: #fbfcff;
}

.status-actions-header {
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
}

.status-actions-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-end;
}

.status-action-wrapper {
  display: inline-flex;
}

.final-status-box {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  color: #38464a;
}

.final-status-box h3 {
  margin: 0 0 4px;
  font-size: 1rem;
  font-weight: 800;
}

.final-status-box p {
  color: #5d6b73;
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

@media (max-width: 720px) {
  .status-actions-header,
  .status-actions-buttons {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
