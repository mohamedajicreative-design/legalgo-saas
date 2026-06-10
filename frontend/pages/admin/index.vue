<template>
  <div class="admin-dashboard">
    <div class="dashboard-header">
      <div>
        <p class="page-eyebrow">Administration</p>
        <h1 class="page-title">Cockpit LegalGo</h1>
        <span>Pilotage des demandes, paiements, services et abonnements.</span>
      </div>
      <v-btn color="primary" variant="tonal" prepend-icon="mdi-refresh" :loading="admin.dashboardLoading" @click="refresh">
        Actualiser
      </v-btn>
    </div>

    <DashboardAlerts v-if="stats" :alerts="stats.alerts" />

    <v-row>
      <v-col cols="12" md="3">
        <MetricCard icon="mdi-account-group-outline" label="Utilisateurs" :value="stats?.summary.users ?? 0" />
      </v-col>
      <v-col cols="12" md="3">
        <MetricCard icon="mdi-folder-outline" label="Demandes" :value="stats?.summary.requests ?? 0" />
      </v-col>
      <v-col cols="12" md="3">
        <MetricCard icon="mdi-calendar-sync" label="Abonnements" :value="stats?.summary.subscriptions ?? 0" />
      </v-col>
      <v-col cols="12" md="3">
        <MetricCard icon="mdi-cash-multiple" label="Revenus payés" :value="formatCurrency(Number(stats?.summary.paidRevenue ?? 0))" />
      </v-col>
    </v-row>

    <div v-if="stats" class="dashboard-grid">
      <RequestsEvolutionChart
        class="grid-wide"
        :data="stats.requestsEvolution"
        :period="period"
        @update:period="setPeriod"
      />
      <ServicesDistributionChart :data="stats.servicesDistribution" />
      <DomiciliationStats :stats="stats.domiciliationStats" />
    </div>

    <v-skeleton-loader v-else type="card, card, card" />
  </div>
</template>

<script setup lang="ts">
import DashboardAlerts from '~/components/admin/DashboardAlerts.vue';
import DomiciliationStats from '~/components/admin/DomiciliationStats.vue';
import RequestsEvolutionChart from '~/components/admin/RequestsEvolutionChart.vue';
import ServicesDistributionChart from '~/components/admin/ServicesDistributionChart.vue';
import MetricCard from '~/components/dashboard/MetricCard.vue';
import type { DashboardPeriod } from '~/types/api';

definePageMeta({ layout: 'admin', middleware: 'admin' });

const admin = useAdminStore();
const period = ref<DashboardPeriod>('30d');
await admin.fetchDashboardStats(period.value);

const stats = computed(() => admin.dashboardStats);

const setPeriod = async (nextPeriod: DashboardPeriod) => {
  period.value = nextPeriod;
  await admin.fetchDashboardStats(nextPeriod);
};

const refresh = () => admin.fetchDashboardStats(period.value);

function formatCurrency(value: number) {
  return value.toLocaleString('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  });
}
</script>

<style scoped>
.admin-dashboard {
  display: grid;
  gap: 22px;
}

.dashboard-header {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  justify-content: space-between;
}

.dashboard-header span {
  display: block;
  margin-top: 6px;
  color: #667085;
}

.dashboard-grid {
  display: grid;
  gap: 22px;
  grid-template-columns: minmax(0, 1.35fr) minmax(360px, 0.65fr);
}

.grid-wide {
  grid-column: 1 / -1;
}

@media (max-width: 1040px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .dashboard-header {
    flex-direction: column;
  }
}
</style>

