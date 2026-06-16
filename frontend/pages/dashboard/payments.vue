<template>
  <div>
    <h1 class="text-h4 font-weight-bold mb-6">Paiements</h1>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">
      {{ error }}
    </v-alert>
    <v-card class="soft-panel">
      <v-table>
        <thead>
          <tr>
            <th>Dossier</th>
            <th>Montant</th>
            <th>Statut</th>
            <th>Date</th>
            <th class="text-right">Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="payment in payments" :key="payment.id">
            <td>{{ payment.request?.reference }}</td>
            <td>{{ formatCurrency(payment.amount) }}</td>
            <td>
              <v-chip size="small" :color="paymentStatusColor(payment.status)" variant="tonal">
                {{ paymentStatusLabel(payment.status) }}
              </v-chip>
            </td>
            <td>{{ formatDate(payment.paymentDate) }}</td>
            <td class="text-right">
              <v-btn
                v-if="payment.status === 'pending'"
                color="primary"
                size="small"
                variant="flat"
                prepend-icon="mdi-credit-card-outline"
                :loading="payingId === payment.id"
                :disabled="payingId !== null && payingId !== payment.id"
                @click="payNow(payment)"
              >
                Régler maintenant
              </v-btn>
              <span v-else class="text-medium-emphasis">—</span>
            </td>
          </tr>
          <tr v-if="!payments.length">
            <td colspan="5" class="text-center text-medium-emphasis py-8">
              Aucun paiement pour le moment.
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card>
  </div>
</template>

<script setup lang="ts">
import type { Payment } from '~/types/api';

definePageMeta({ layout: 'dashboard', middleware: 'auth' });

const api = useApi();
const requests = useRequestsStore();
const error = ref('');
const payingId = ref<number | null>(null);
const response = await api('/payments') as { data: Payment[] };
const payments = computed(() => response.data);

const formatCurrency = (value?: string | number | null) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(Number(value ?? 0));

const formatDate = (value?: string | null) => (value ? new Date(value).toLocaleDateString('fr-FR') : '-');

const paymentStatusLabel = (status: string) =>
  ({
    pending: 'En attente',
    paid: 'Payé',
    failed: 'Échoué',
    cancelled: 'Annulé',
  })[status] ?? status;

const paymentStatusColor = (status: string) =>
  ({
    pending: 'warning',
    paid: 'success',
    failed: 'error',
    cancelled: 'grey',
  })[status] ?? 'primary';

const payNow = async (payment: Payment) => {
  error.value = '';
  const requestId = payment.request?.id;

  if (!requestId) {
    error.value = 'Impossible de retrouver la demande liée à ce paiement.';
    return;
  }

  payingId.value = payment.id;
  try {
    const checkoutUrl = await requests.checkout(requestId);
    if (!checkoutUrl) {
      throw new Error('Aucune URL de paiement retournée.');
    }
    window.location.href = checkoutUrl;
  } catch (err: any) {
    error.value =
      err?.data?.message
      || err?.data?.details
      || err?.message
      || 'Impossible de préparer le paiement pour le moment. Veuillez réessayer.';
  } finally {
    payingId.value = null;
  }
};
</script>
