<template>
  <div>
    <h1 class="text-h4 font-weight-bold mb-6">Abonnements de domiciliation</h1>
    <v-card class="soft-panel mb-4">
      <div class="subscription-filters">
        <v-select
          v-model="filters.plan"
          label="Formule"
          :items="planOptions"
          item-title="label"
          item-value="value"
          density="compact"
          hide-details
          variant="outlined"
        />
        <v-select
          v-model="filters.status"
          label="Statut"
          :items="statusFilterOptions"
          item-title="label"
          item-value="value"
          density="compact"
          hide-details
          variant="outlined"
        />
        <v-btn variant="text" color="primary" @click="resetFilters">Réinitialiser</v-btn>
      </div>
    </v-card>
    <v-card class="soft-panel">
      <v-table>
        <thead>
          <tr>
            <th>Client</th>
            <th>Request référence</th>
            <th>Formule</th>
            <th>Montant</th>
            <th>Début</th>
            <th>Expiration</th>
            <th>Statut</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="subscription in admin.subscriptions" :key="subscription.id">
            <td>{{ subscription.user?.email }}</td>
            <td>{{ subscription.request?.reference || '-' }}</td>
            <td>{{ subscription.plan?.title || subscription.formula }}</td>
            <td>{{ formatCurrency(subscriptionAmount(subscription)) }}</td>
            <td>{{ subscription.startDate || '-' }}</td>
            <td>{{ subscription.expiresAt || subscription.endDate || subscription.renewalDate }}</td>
            <td>
              <v-select
                :model-value="subscription.status"
                :items="statusOptions"
                item-title="label"
                item-value="value"
                density="compact"
                hide-details
                variant="outlined"
                style="min-width: 150px"
                @update:model-value="updateStatus(subscription, String($event))"
              />
            </td>
            <td>
              <div class="d-flex ga-2">
                <v-tooltip text="Voir détails" location="top">
                  <template #activator="{ props }">
                    <v-btn v-bind="props" size="small" icon="mdi-eye-outline" variant="text" @click="selectedSubscription = subscription" />
                  </template>
                </v-tooltip>
                <v-btn size="small" variant="text" prepend-icon="mdi-email-outline" @click="sendReminder(subscription)">
                  Rappel
                </v-btn>
              </div>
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
            <v-list-item title="Client" :subtitle="selectedSubscription.user?.email || '-'" />
            <v-list-item title="Request référence" :subtitle="selectedSubscription.request?.reference || '-'" />
            <v-list-item title="Service lié" :subtitle="selectedSubscription.request?.service?.title || 'Domiciliation seule'" />
            <v-list-item title="Formule" :subtitle="selectedSubscription.plan?.title || selectedSubscription.formula" />
            <v-list-item title="Montant" :subtitle="formatCurrency(subscriptionAmount(selectedSubscription))" />
            <v-list-item title="Statut" :subtitle="selectedSubscription.status" />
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
definePageMeta({ layout: 'admin', middleware: 'admin' });

const admin = useAdminStore();
const api = useApi();
const confirmDialog = useConfirmDialog();
const filters = reactive({
  plan: 'all',
  status: 'all',
});

const planOptions = [
  { label: 'Toutes les formules', value: 'all' },
  { label: 'Mensuel', value: 'monthly' },
  { label: 'Annuel', value: 'annual' },
  { label: 'Bi-annuel', value: 'biannual' },
];

const statusFilterOptions = [
  { label: 'Tous les statuts', value: 'all' },
  { label: 'Actif', value: 'active' },
  { label: 'Expiré', value: 'expired' },
  { label: 'Suspendu / en retard', value: 'past_due' },
  { label: 'Résilié', value: 'cancelled' },
];

await admin.fetchSubscriptions(filters);

const statusOptions = [
  { label: 'Actif', value: 'active' },
  { label: 'En retard', value: 'past_due' },
  { label: 'Expiré', value: 'expired' },
  { label: 'Résilié', value: 'cancelled' },
];

watch(filters, () => {
  void admin.fetchSubscriptions(filters);
});

function resetFilters() {
  filters.plan = 'all';
  filters.status = 'all';
}

const selectedSubscription = ref<typeof admin.subscriptions[number] | null>(null);
const detailsOpen = computed({
  get: () => Boolean(selectedSubscription.value),
  set: (value) => {
    if (!value) selectedSubscription.value = null;
  },
});
const formatDate = (value?: string) => (value ? new Date(value).toLocaleString('fr-FR') : '-');
const formatCurrency = (value?: string | number | null) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(Number(value ?? 0));
const subscriptionAmount = (subscription: typeof admin.subscriptions[number]) =>
  subscription.plan?.amount ?? subscription.amount ?? subscription.monthlyPrice;

const statusLabel = (status: string) => statusOptions.find((option) => option.value === status)?.label ?? status;

const updateStatus = async (subscription: typeof admin.subscriptions[number], status: string) => {
  if (subscription.status === status) return;
  const ok = await confirmDialog.confirm({
    message: `Confirmer le passage de cet abonnement en "${statusLabel(status)}" ?`,
  });
  if (!ok) {
    await admin.fetchSubscriptions();
    return;
  }
  const response = await api(`/admin/subscriptions/${subscription.id}/status`, {
    method: 'PATCH',
    body: { status },
  }) as { data: typeof subscription };
  const index = admin.subscriptions.findIndex((item) => item.id === subscription.id);
  if (index >= 0) admin.subscriptions[index] = response.data;
  if (selectedSubscription.value?.id === subscription.id) selectedSubscription.value = response.data;
};

const sendReminder = async (subscription: typeof admin.subscriptions[number]) => {
  const ok = await confirmDialog.confirm({
    message: `Envoyer un rappel d’échéance à ${subscription.user?.email || 'ce client'} ?`,
  });
  if (!ok) return;
  await api(`/admin/subscriptions/${subscription.id}/reminder`, { method: 'POST' });
};
</script>

<style scoped>
.subscription-filters {
  display: grid;
  gap: 12px;
  align-items: center;
  grid-template-columns: minmax(180px, 240px) minmax(180px, 240px) auto;
}

@media (max-width: 720px) {
  .subscription-filters {
    grid-template-columns: 1fr;
  }
}
</style>
