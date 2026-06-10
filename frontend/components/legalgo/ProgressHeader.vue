<template>
  <header class="progress-header">
    <div class="progress-copy">
      <p>{{ eyebrow }}</p>
      <h1>{{ title }}</h1>
      <span>{{ subtitle }}</span>
    </div>

    <div class="progress-meter">
      <strong>{{ progress }}%</strong>
      <v-progress-linear :model-value="progress" color="primary" height="8" rounded />
      <span>Étape {{ current }} sur {{ total }}</span>
    </div>
  </header>
</template>

<script setup lang="ts">
defineProps<{
  eyebrow: string;
  title: string;
  subtitle: string;
  current: number;
  total: number;
  progress: number;
}>();
</script>

<style scoped>
.progress-header {
  display: grid;
  gap: 24px;
  align-items: end;
  padding: 28px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid #d7dce5;
  border-radius: 8px;
  grid-template-columns: minmax(0, 1fr) minmax(240px, 320px);
  position: sticky;
  top: 12px;
  z-index: 5;
  backdrop-filter: blur(12px);
  box-shadow: 0 18px 50px rgba(56, 70, 74, 0.08);
}

.progress-copy p,
.progress-copy span,
.progress-meter span {
  color: #667085;
}

.progress-copy p {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
}

.progress-copy h1 {
  margin: 0 0 8px;
  color: #38464a;
  font-size: clamp(28px, 4vw, 44px);
  line-height: 1.08;
}

.progress-copy span {
  display: block;
  max-width: 680px;
  line-height: 1.6;
}

.progress-meter {
  display: grid;
  gap: 10px;
}

.progress-meter strong {
  color: #4552c6;
  font-size: 26px;
}

@media (max-width: 760px) {
  .progress-header {
    grid-template-columns: 1fr;
    padding: 22px;
  }
}
</style>
