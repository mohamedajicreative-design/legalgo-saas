<template>
  <v-card class="stats-card" elevation="0">
    <div class="card-heading">
      <p>Services</p>
      <h2>Répartition des demandes</h2>
    </div>

    <div class="bars">
      <div v-for="item in normalizedData" :key="item.label" class="bar-row">
        <div class="bar-label">
          <strong>{{ item.label }}</strong>
          <span>{{ item.count }} demande{{ item.count > 1 ? 's' : '' }} · {{ item.percentage }}%</span>
        </div>
        <div class="bar-track">
          <span class="bar-fill" :style="{ width: `${item.width}%` }" />
        </div>
      </div>
      <div v-if="!normalizedData.length" class="empty-chart">
        Aucune demande enregistrée pour le moment.
      </div>
    </div>
  </v-card>
</template>

<script setup lang="ts">
import type { AdminDashboardStats } from '~/types/api';

const props = defineProps<{
  data: AdminDashboardStats['servicesDistribution'];
}>();

const normalizedData = computed(() => {
  const max = Math.max(1, ...props.data.map((item) => item.count));
  return props.data.map((item) => ({
    ...item,
    width: Math.max(4, (item.count / max) * 100),
  }));
});
</script>

<style scoped>
.stats-card {
  padding: 20px;
  background: #ffffff;
  border: 1px solid #e0e4eb;
  border-radius: 16px;
  box-shadow: 0 16px 42px rgba(56, 70, 74, 0.07);
}

.card-heading {
  display: grid;
  gap: 4px;
  margin-bottom: 18px;
}

.card-heading p,
.card-heading h2 {
  margin: 0;
}

.card-heading p {
  color: #667085;
  font-size: 12px;
  font-weight: 900;
  text-transform: uppercase;
}

.card-heading h2 {
  color: #38464a;
}

.bars {
  display: grid;
  gap: 14px;
}

.bar-row {
  display: grid;
  gap: 8px;
}

.bar-label {
  display: flex;
  gap: 12px;
  align-items: baseline;
  justify-content: space-between;
}

.bar-label strong {
  color: #38464a;
}

.bar-label span {
  color: #667085;
  font-size: 13px;
  font-weight: 800;
}

.bar-track {
  height: 12px;
  overflow: hidden;
  background: #f0f3f8;
  border-radius: 999px;
}

.bar-fill {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #4552c6 0%, #6f7af0 100%);
  border-radius: inherit;
}

.empty-chart {
  display: grid;
  min-height: 220px;
  color: #667085;
  place-items: center;
  text-align: center;
  font-weight: 800;
}

@media (max-width: 620px) {
  .bar-label {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>

