<template>
  <div>
    <div class="d-flex align-end mb-6">
      <div>
        <p class="text-caption text-medium-emphasis mb-1">Espace client</p>
        <h1 class="text-h4 font-weight-bold">Vue générale</h1>
      </div>
      <v-spacer />
      <v-btn color="primary" prepend-icon="mdi-plus" to="/">Nouvelle demande</v-btn>
    </div>

    <v-row>
      <v-col cols="12" md="4">
        <MetricCard icon="mdi-folder-outline" label="Demandes" :value="requests.requests.length" />
      </v-col>
      <v-col cols="12" md="4">
        <MetricCard icon="mdi-progress-clock" label="En cours" :value="inProgress" />
      </v-col>
      <v-col cols="12" md="4">
        <MetricCard icon="mdi-check-circle-outline" label="Terminées" :value="completed" />
      </v-col>
    </v-row>

    <v-card class="soft-panel pa-5 mt-6">
      <div class="d-flex align-center mb-4">
        <h2 class="text-h6">Dernières demandes</h2>
        <v-spacer />
        <v-btn variant="text" to="/dashboard/requests">Tout voir</v-btn>
      </div>
      <v-table>
        <thead>
          <tr>
            <th>Référence</th>
            <th>Service</th>
            <th>Option</th>
            <th>Statut</th>
            <th>Paiement</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="request in requests.requests.slice(0, 5)" :key="request.id">
            <td>{{ request.reference }}</td>
            <td>
              <div class="font-weight-bold">{{ request.service?.title }}</div>
              <div class="text-caption text-medium-emphasis">Pack : {{ request.pack?.title || '-' }}</div>
            </td>
            <td>
              <v-chip v-if="request.domiciliationSubscription" size="small" color="primary" variant="tonal">
                {{ domiciliationOptionLabel(request) }}
              </v-chip>
              <span v-else class="text-medium-emphasis">-</span>
            </td>
            <td><v-chip size="small" color="secondary" variant="tonal">{{ request.status }}</v-chip></td>
            <td><v-chip size="small" color="primary" variant="tonal">{{ request.paymentStatus }}</v-chip></td>
          </tr>
        </tbody>
      </v-table>
    </v-card>
  </div>
</template>

<script setup lang="ts">
import MetricCard from '~/components/dashboard/MetricCard.vue';

definePageMeta({ layout: 'dashboard', middleware: 'auth' });

const requests = useRequestsStore();
await requests.fetchMine();

const completed = computed(() => requests.requests.filter((request) => request.status === 'completed').length);
const inProgress = computed(() => requests.requests.filter((request) => request.status !== 'completed').length);

const domiciliationOptionLabel = (request: typeof requests.requests[number]) => {
  const subscription = request.domiciliationSubscription;
  return subscription ? `Domiciliation LegalGo - ${subscription.plan?.title || subscription.formula}` : '-';
};
</script>
