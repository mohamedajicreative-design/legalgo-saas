<template>
  <v-card class="stats-card" elevation="0">
    <div class="card-heading">
      <p>Domiciliation</p>
      <h2>Abonnements et revenus</h2>
    </div>

    <div class="domiciliation-kpis">
      <div>
        <span>Actifs</span>
        <strong>{{ stats.active }}</strong>
      </div>
      <div>
        <span>Expirés</span>
        <strong>{{ stats.expired }}</strong>
      </div>
      <div>
        <span>À renouveler sous 30j</span>
        <strong>{{ stats.renewingSoon }}</strong>
      </div>
      <div>
        <span>Montant généré</span>
        <strong>{{ formatCurrency(stats.generatedAmount) }}</strong>
      </div>
    </div>

    <div class="formula-list">
      <div v-for="formula in formulas" :key="formula.formula" class="formula-row">
        <div class="formula-top">
          <strong>{{ formula.formula }}</strong>
          <span>{{ formula.count }} · {{ formula.percentage }}%</span>
        </div>
        <div class="formula-bar">
          <span :style="{ width: `${formula.width}%` }" />
        </div>
        <small>{{ formatCurrency(formula.amount) }} générés</small>
      </div>
      <div v-if="!formulas.length" class="empty-chart">
        Aucun abonnement de domiciliation pour le moment.
      </div>
    </div>
  </v-card>
</template>

<script setup lang="ts">
import type { AdminDashboardStats } from '~/types/api';

const props = defineProps<{
  stats: AdminDashboardStats['domiciliationStats'];
}>();

const formulas = computed(() =>
  props.stats.formulas.map((formula) => ({
    ...formula,
    width: Math.max(5, formula.percentage),
  })),
);

function formatCurrency(value: number) {
  return value.toLocaleString('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  });
}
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

.domiciliation-kpis {
  display: grid;
  gap: 10px;
  margin-bottom: 18px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.domiciliation-kpis div {
  display: grid;
  gap: 4px;
  padding: 14px;
  background: #f6f8fb;
  border: 1px solid #e0e4eb;
  border-radius: 12px;
}

.domiciliation-kpis span {
  color: #667085;
  font-size: 12px;
  font-weight: 800;
}

.domiciliation-kpis strong {
  color: #38464a;
  font-size: 24px;
}

.formula-list {
  display: grid;
  gap: 14px;
}

.formula-row {
  display: grid;
  gap: 7px;
}

.formula-top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.formula-top strong {
  color: #38464a;
}

.formula-top span,
.formula-row small {
  color: #667085;
  font-weight: 800;
}

.formula-bar {
  height: 10px;
  overflow: hidden;
  background: #f0f3f8;
  border-radius: 999px;
}

.formula-bar span {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #4552c6 0%, #7ec8a5 100%);
}

.empty-chart {
  display: grid;
  min-height: 160px;
  color: #667085;
  place-items: center;
  text-align: center;
  font-weight: 800;
}

@media (max-width: 620px) {
  .domiciliation-kpis {
    grid-template-columns: 1fr;
  }
}
</style>

