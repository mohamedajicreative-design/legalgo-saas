<template>
  <div>
    <h1 class="text-h4 font-weight-bold mb-6">Paiements</h1>
    <v-card class="soft-panel">
      <v-table>
        <thead>
          <tr>
            <th>Dossier</th>
            <th>Montant</th>
            <th>Statut</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="payment in payments" :key="payment.id">
            <td>{{ payment.request?.reference }}</td>
            <td>{{ payment.amount }} €</td>
            <td><v-chip size="small" color="primary" variant="tonal">{{ payment.status }}</v-chip></td>
            <td>{{ payment.paymentDate ?? '-' }}</td>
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
const response = await api('/payments') as { data: Payment[] };
const payments = computed(() => response.data);
</script>
