<template>
  <v-card class="stats-card" elevation="0">
    <div class="card-heading">
      <div>
        <p>Évolution</p>
        <h2>Demandes créées</h2>
      </div>
      <v-btn-toggle
        :model-value="period"
        class="period-toggle"
        color="primary"
        density="comfortable"
        mandatory
        variant="outlined"
        @update:model-value="updatePeriod"
      >
        <v-btn v-for="item in periods" :key="item.value" :value="item.value">{{ item.label }}</v-btn>
      </v-btn-toggle>
    </div>

    <div class="chart-wrap">
      <svg viewBox="0 0 720 280" role="img" aria-label="Évolution des demandes">
        <line v-for="line in gridLines" :key="line" x1="42" x2="700" :y1="line" :y2="line" class="grid-line" />
        <path :d="areaPath" class="area-path" />
        <path :d="linePath" class="line-path" />
        <g v-for="point in points" :key="point.label">
          <circle :cx="point.x" :cy="point.y" r="4" class="point" />
        </g>
        <g v-for="label in visibleLabels" :key="label.label">
          <text :x="label.x" y="266" text-anchor="middle" class="axis-label">{{ label.label }}</text>
        </g>
        <text x="42" y="18" class="axis-label">{{ maxValue }}</text>
        <text x="42" y="238" class="axis-label">0</text>
      </svg>
    </div>
  </v-card>
</template>

<script setup lang="ts">
import type { AdminDashboardStats, DashboardPeriod } from '~/types/api';

const props = defineProps<{
  data: AdminDashboardStats['requestsEvolution'];
  period: DashboardPeriod;
}>();

const emit = defineEmits<{
  'update:period': [period: DashboardPeriod];
}>();

const periods = [
  { label: '7 jours', value: '7d' },
  { label: '30 jours', value: '30d' },
  { label: '3 mois', value: '3m' },
  { label: '12 mois', value: '12m' },
] satisfies Array<{ label: string; value: DashboardPeriod }>;

const gridLines = [38, 88, 138, 188, 238];
const maxValue = computed(() => Math.max(1, ...props.data.map((item) => item.count)));
const points = computed(() => {
  const width = 658;
  const height = 200;
  const left = 42;
  const top = 38;
  const denominator = Math.max(1, props.data.length - 1);
  return props.data.map((item, index) => ({
    label: item.label,
    count: item.count,
    x: left + (index / denominator) * width,
    y: top + height - (item.count / maxValue.value) * height,
  }));
});
const linePath = computed(() =>
  points.value.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' '),
);
const areaPath = computed(() => {
  if (!points.value.length) return '';
  const first = points.value[0];
  const last = points.value[points.value.length - 1];
  return `${linePath.value} L ${last.x} 238 L ${first.x} 238 Z`;
});
const visibleLabels = computed(() => {
  const step = props.data.length > 10 ? Math.ceil(props.data.length / 6) : 1;
  return points.value.filter((_, index) => index % step === 0 || index === points.value.length - 1);
});

const updatePeriod = (value: unknown) => {
  if (value === '7d' || value === '30d' || value === '3m' || value === '12m') {
    emit('update:period', value);
  }
};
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
  display: flex;
  gap: 16px;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 16px;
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

.period-toggle {
  flex-wrap: wrap;
}

.chart-wrap {
  min-height: 280px;
  overflow: hidden;
}

svg {
  width: 100%;
  height: auto;
}

.grid-line {
  stroke: #e0e4eb;
  stroke-width: 1;
}

.area-path {
  fill: rgba(69, 82, 198, 0.1);
}

.line-path {
  fill: none;
  stroke: #4552c6;
  stroke-width: 4;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.point {
  fill: #ffffff;
  stroke: #4552c6;
  stroke-width: 3;
}

.axis-label {
  fill: #667085;
  font-size: 12px;
  font-weight: 700;
}

@media (max-width: 760px) {
  .card-heading {
    flex-direction: column;
  }
}
</style>
