<template>
  <div>
    <h1 class="text-h4 font-weight-bold mb-6">Mes abonnements</h1>
    <v-alert v-if="success" type="success" variant="tonal" class="mb-4">{{ success }}</v-alert>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
    <v-card class="soft-panel">
      <v-table>
        <thead>
          <tr>
            <th>Service</th>
            <th>Plan</th>
            <th>Prix</th>
            <th>Demande liée</th>
            <th>Date début</th>
            <th>Date expiration</th>
            <th>Statut</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="subscription in subscriptions" :key="subscription.id">
            <td>Domiciliation LegalGo</td>
            <td>{{ subscription.plan?.title || subscription.formula }}</td>
            <td>{{ formatCurrency(subscriptionAmount(subscription)) }}</td>
            <td>{{ subscription.request?.reference || '-' }}</td>
            <td>{{ subscription.startDate || '-' }}</td>
            <td>{{ subscription.expiresAt || subscription.endDate || subscription.renewalDate }}</td>
            <td><v-chip size="small" :color="statusColor(subscription.status)" variant="tonal">{{ statusLabel(subscription.status) }}</v-chip></td>
            <td class="d-flex ga-2 py-2">
              <v-btn size="small" variant="tonal" prepend-icon="mdi-eye-outline" @click="selectedSubscription = subscription">
                Voir détails
              </v-btn>
              <v-tooltip
                v-if="!canRenew(subscription)"
                text="Le renouvellement sera disponible 30 jours avant l’expiration."
                location="top"
              >
                <template #activator="{ props }">
                  <span v-bind="props">
                    <v-btn size="small" color="primary" variant="tonal" prepend-icon="mdi-refresh" disabled>
                      Renouveler
                    </v-btn>
                  </span>
                </template>
              </v-tooltip>
              <v-btn
                v-else
                size="small"
                color="primary"
                variant="tonal"
                prepend-icon="mdi-refresh"
                @click="renew(subscription)"
              >
                Renouveler
              </v-btn>
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <v-dialog v-model="detailsOpen" max-width="760" scrollable>
      <v-card rounded="lg">
        <v-card-title class="d-flex align-center">
          Détails abonnement
          <v-spacer />
          <v-btn icon variant="text" @click="selectedSubscription = null"><v-icon icon="mdi-close" /></v-btn>
        </v-card-title>
        <v-card-text v-if="selectedSubscription">
          <v-list density="compact">
            <v-list-item title="Service" subtitle="Domiciliation LegalGo" />
            <v-list-item title="Plan" :subtitle="selectedSubscription.plan?.title || selectedSubscription.formula" />
            <v-list-item title="Prix" :subtitle="formatCurrency(subscriptionAmount(selectedSubscription))" />
            <v-list-item title="Demande liée" :subtitle="selectedSubscription.request?.reference || '-'" />
            <v-list-item title="Statut" :subtitle="statusLabel(selectedSubscription.status)" />
            <v-list-item title="Date début" :subtitle="selectedSubscription.startDate || '-'" />
            <v-list-item title="Date expiration" :subtitle="selectedSubscription.expiresAt || selectedSubscription.endDate || selectedSubscription.renewalDate" />
          </v-list>
          <h3 class="text-subtitle-1 font-weight-bold mt-6 mb-3">Paiements liés</h3>
          <v-table density="compact">
            <tbody>
              <tr v-for="payment in selectedSubscription.payments || []" :key="payment.id">
                <td>{{ payment.amount }} €</td>
                <td>{{ payment.status }}</td>
                <td>{{ formatDate(payment.paidAt) }}</td>
              </tr>
              <tr v-if="!selectedSubscription.payments?.length"><td>Aucun paiement lié.</td></tr>
            </tbody>
          </v-table>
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
import type { DomiciliationSubscription } from '~/types/api';

definePageMeta({ layout: 'dashboard', middleware: 'auth' });

const api = useApi();
const confirmDialog = useConfirmDialog();
const success = ref('');
const error = ref('');
const response = await api('/subscriptions/me') as { data: DomiciliationSubscription[] };
const subscriptions = ref(response.data);
const selectedSubscription = ref<DomiciliationSubscription | null>(null);
const detailsOpen = computed({
  get: () => Boolean(selectedSubscription.value),
  set: (value) => {
    if (!value) selectedSubscription.value = null;
  },
});

const renew = async (subscription: DomiciliationSubscription) => {
  success.value = '';
  error.value = '';
  if (!canRenew(subscription)) {
    error.value = 'Le renouvellement est disponible uniquement 30 jours avant l’expiration.';
    return;
  }
  const ok = await confirmDialog.confirm({
    message: `Confirmer le renouvellement de l’abonnement "${subscription.formula}" ?`,
  });
  if (!ok) return;
  try {
    const result = await api(`/subscriptions/${subscription.id}/renew`, { method: 'POST' }) as { data: DomiciliationSubscription };
    const index = subscriptions.value.findIndex((item) => item.id === subscription.id);
    if (index >= 0) subscriptions.value[index] = result.data;
    if (selectedSubscription.value?.id === subscription.id) selectedSubscription.value = result.data;
    success.value = 'Renouvellement enregistré avec succès.';
  } catch (err: any) {
    error.value = err?.data?.message || err?.message || 'Impossible de renouveler cet abonnement pour le moment.';
  }
};

const statusLabel = (status: string) =>
  ({
    active: 'Actif',
    past_due: 'En retard',
    expired: 'Expiré',
    cancelled: 'Résilié',
  })[status] ?? status;

const statusColor = (status: string) =>
  ({
    active: 'success',
    past_due: 'warning',
    expired: 'error',
    cancelled: 'grey',
  })[status] ?? 'secondary';

const formatDate = (value?: string) => (value ? new Date(value).toLocaleString('fr-FR') : '-');
const formatCurrency = (value?: string | number | null) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(Number(value ?? 0));
const subscriptionAmount = (subscription: DomiciliationSubscription) =>
  subscription.plan?.amount ?? subscription.amount ?? subscription.monthlyPrice;

const expirationValue = (subscription: DomiciliationSubscription) =>
  subscription.expiresAt || subscription.endDate || subscription.renewalDate;

const startOfDay = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate());

const daysUntilExpiration = (subscription: DomiciliationSubscription) => {
  const expiration = expirationValue(subscription);
  if (!expiration) return Number.POSITIVE_INFINITY;
  const today = startOfDay(new Date());
  const expirationDate = startOfDay(new Date(expiration));
  return Math.ceil((expirationDate.getTime() - today.getTime()) / 86_400_000);
};

const canRenew = (subscription: DomiciliationSubscription) => daysUntilExpiration(subscription) <= 30;
</script>
