<template>
  <div>
    <div class="d-flex align-end mb-6">
      <div>
        <p class="text-caption text-medium-emphasis mb-1">Suivi dossiers</p>
        <h1 class="text-h4 font-weight-bold">Mes demandes</h1>
      </div>
      <v-spacer />
      <v-btn color="primary" prepend-icon="mdi-plus" to="/">Nouvelle demande</v-btn>
    </div>

    <v-card class="soft-panel mb-6">
      <v-table>
        <thead>
          <tr>
            <th>Référence</th>
            <th>Service</th>
            <th>Pack</th>
            <th>Option</th>
            <th>Prix</th>
            <th>Statut</th>
            <th>Paiement</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="request in requests.requests" :key="request.id">
            <td>{{ request.reference }}</td>
            <td>{{ request.service?.title }}</td>
            <td>{{ request.pack?.title }}</td>
            <td>
              <v-chip v-if="request.domiciliationSubscription" size="small" color="primary" variant="tonal">
                {{ domiciliationOptionLabel(request) }}
              </v-chip>
              <span v-else class="text-medium-emphasis">-</span>
            </td>
            <td>{{ formatCurrency(requestPaidTotal(request)) }}</td>
            <td><v-chip size="small" color="secondary" variant="tonal">{{ request.status }}</v-chip></td>
            <td><v-chip size="small" color="primary" variant="tonal">{{ request.paymentStatus }}</v-chip></td>
            <td>
              <v-btn size="small" variant="tonal" prepend-icon="mdi-eye-outline" @click="selectedRequest = request">
                Voir détails
              </v-btn>
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <v-card class="soft-panel pa-5 mb-6">
      <div class="d-flex align-center mb-4">
        <div>
          <p class="text-caption text-medium-emphasis mb-1">Documents liés à vos dossiers</p>
          <h2 class="text-h6 font-weight-bold">Mes documents</h2>
        </div>
      </div>
      <v-expansion-panels>
        <v-expansion-panel v-for="request in requests.requests" :key="`docs-${request.id}`">
          <v-expansion-panel-title>
            {{ request.reference }} · {{ request.service?.title || 'Demande' }}
          </v-expansion-panel-title>
          <v-expansion-panel-text>
            <DocumentsPanel
              :request-id="request.id"
              :service-id="request.service?.id"
              :request-status="request.status"
              :required-documents="request.service?.requiredDocuments"
              :documents="request.documents"
              @updated="request.documents = $event"
            />
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>
    </v-card>

    <v-dialog v-model="detailsOpen" max-width="860" scrollable>
      <v-card rounded="lg">
        <v-card-title class="d-flex align-center">
          Détails de la demande
          <v-spacer />
          <v-btn icon variant="text" @click="selectedRequest = null">
            <v-icon icon="mdi-close" />
          </v-btn>
        </v-card-title>
        <v-card-text v-if="selectedRequest">
          <v-row>
            <v-col cols="12" md="6">
              <v-list density="compact">
                <v-list-item title="Référence" :subtitle="selectedRequest.reference" />
                <v-list-item title="Service" :subtitle="selectedRequest.service?.title || '-'" />
                <v-list-item title="Pack" :subtitle="selectedRequest.pack?.title || '-'" />
                <v-list-item title="Option" :subtitle="domiciliationOptionLabel(selectedRequest)" />
                <v-list-item title="Statut" :subtitle="selectedRequest.status" />
                <v-list-item title="Paiement" :subtitle="selectedRequest.paymentStatus" />
                <v-list-item title="Date création" :subtitle="formatDate(selectedRequest.createdAt)" />
              </v-list>
            </v-col>
            <v-col cols="12" md="6">
              <h3 class="text-subtitle-1 font-weight-bold mb-3">Réponses du formulaire</h3>
              <v-table density="compact">
                <tbody>
                  <tr v-for="answer in selectedRequest.answers || []" :key="answer.id">
                    <td>{{ formatFieldLabel(answer.fieldName) }}</td>
                    <td>{{ formatAnswer(answer.fieldValue, answer.fieldName) }}</td>
                  </tr>
                  <tr v-if="!selectedRequest.answers?.length">
                    <td colspan="2">Aucune réponse enregistrée.</td>
                  </tr>
                </tbody>
              </v-table>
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

          <DocumentsPanel
            class="mt-6"
            :request-id="selectedRequest.id"
            :service-id="selectedRequest.service?.id"
            :request-status="selectedRequest.status"
            :required-documents="selectedRequest.service?.requiredDocuments"
            :documents="selectedRequest.documents"
            @updated="selectedRequest.documents = $event"
          />
        </v-card-text>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup lang="ts">
import DocumentsPanel from '~/components/dashboard/DocumentsPanel.vue';

definePageMeta({ layout: 'dashboard', middleware: 'auth' });

const requests = useRequestsStore();
await requests.fetchMine();

const selectedRequest = ref<typeof requests.requests[number] | null>(null);
const detailsOpen = computed({
  get: () => Boolean(selectedRequest.value),
  set: (value) => {
    if (!value) selectedRequest.value = null;
  },
});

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
