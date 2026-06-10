<template>
  <article class="service-card">
    <div class="service-icon">
      <v-icon :icon="icon" size="24" />
    </div>

    <div class="service-content">
      <p class="service-category">{{ service.category?.title ?? categoryLabel }}</p>
      <h2>{{ service.title }}</h2>
      <p>{{ service.description }}</p>
    </div>

    <div class="service-footer">
      <span>{{ service.packs.length }} pack{{ service.packs.length > 1 ? 's' : '' }}</span>
      <v-btn color="primary" :to="to" append-icon="mdi-arrow-right">Commencer</v-btn>
    </div>
  </article>
</template>

<script setup lang="ts">
import type { LegalService } from '~/types/api';

defineProps<{
  service: LegalService;
  to: string;
  categoryLabel?: string;
  icon?: string;
}>();
</script>

<style scoped>
.service-card {
  display: flex;
  flex-direction: column;
  gap: 18px;
  height: 100%;
  min-height: 260px;
  padding: 24px;
  background: #fff;
  border: 1px solid #d7dce5;
  border-radius: 8px;
  transition: border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease;
}

.service-card:hover {
  border-color: #4552c6;
  box-shadow: 0 18px 42px rgba(56, 70, 74, 0.11);
  transform: translateY(-2px);
}

.service-icon {
  display: grid;
  width: 48px;
  height: 48px;
  color: #4552c6;
  place-items: center;
  background: #eef0ff;
  border-radius: 8px;
}

.service-content {
  flex: 1;
}

.service-category {
  margin: 0 0 8px;
  color: #667085;
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
}

h2 {
  margin: 0 0 10px;
  color: #38464a;
  font-size: 22px;
  line-height: 1.25;
}

.service-content p:last-child {
  margin: 0;
  color: #667085;
  line-height: 1.6;
}

.service-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-top: 16px;
  border-top: 1px solid #e0e4eb;
}

.service-footer span {
  color: #667085;
  font-size: 14px;
}
</style>
