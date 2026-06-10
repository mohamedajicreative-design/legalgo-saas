<template>
  <button type="button" class="pack-card" :class="{ selected }" @click="$emit('select')">
    <span v-if="pack.recommended" class="recommended-badge">Recommandé</span>

    <div class="pack-top">
      <div>
        <p class="pack-kicker">Pack</p>
        <h3>{{ pack.title }}</h3>
      </div>
      <v-icon :icon="selected ? 'mdi-check-circle' : 'mdi-circle-outline'" size="24" />
    </div>

    <p class="pack-description">{{ pack.description }}</p>

    <div class="pack-price">
      <strong>{{ price }}</strong>
      <span>TTC</span>
    </div>

    <div class="pack-meta">
      <v-icon icon="mdi-timer-outline" size="18" />
      <span>{{ pack.delayDays }} jour{{ pack.delayDays > 1 ? 's' : '' }} ouvré{{ pack.delayDays > 1 ? 's' : '' }}</span>
    </div>

    <ul v-if="pack.benefits?.length" class="benefit-list">
      <li v-for="benefit in pack.benefits" :key="benefit">
        <v-icon icon="mdi-check" size="16" />
        <span>{{ benefit }}</span>
      </li>
    </ul>
  </button>
</template>

<script setup lang="ts">
import type { Pack } from '~/types/api';

const props = defineProps<{
  pack: Pack;
  selected: boolean;
}>();

defineEmits<{
  select: [];
}>();

const price = computed(() => `${Number(props.pack.price).toLocaleString('fr-FR')} €`);
</script>

<style scoped>
.pack-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  min-height: 252px;
  height: 100%;
  padding: 22px;
  color: #38464a;
  text-align: left;
  background: linear-gradient(180deg, #ffffff 0%, #fbfcff 100%);
  border: 1px solid rgba(215, 220, 229, 0.92);
  border-radius: 8px;
  cursor: pointer;
  overflow: hidden;
  transition: border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease, background 160ms ease;
}

.pack-card:hover,
.pack-card.selected {
  border-color: #4552c6;
  box-shadow: 0 22px 48px rgba(69, 82, 198, 0.14);
  transform: translateY(-2px);
}

.pack-card.selected {
  background: linear-gradient(180deg, #ffffff 0%, #f3f5ff 100%);
}

.pack-card::after {
  position: absolute;
  inset: 0;
  pointer-events: none;
  border: 1px solid transparent;
  border-radius: inherit;
  content: "";
}

.pack-card.selected::after {
  border-color: rgba(69, 82, 198, 0.22);
}

.recommended-badge {
  align-self: flex-start;
  padding: 5px 10px;
  color: #7a4a08;
  background: #fff0d2;
  border: 1px solid #f6dca4;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 0;
  text-transform: uppercase;
}

.pack-top {
  display: flex;
  justify-content: space-between;
  gap: 16px;
}

.pack-kicker {
  margin: 0 0 4px;
  color: #667085;
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
}

h3 {
  margin: 0;
  color: #38464a;
  font-size: 20px;
}

.pack-description {
  flex: 1;
  margin: 0;
  color: #667085;
  line-height: 1.55;
}

.pack-price {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.pack-price strong {
  color: #38464a;
  font-size: 34px;
  line-height: 1;
}

.pack-price span,
.pack-meta {
  color: #667085;
  font-size: 14px;
}

.pack-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid #edf0f5;
}

.benefit-list {
  display: grid;
  gap: 7px;
  padding: 0;
  margin: 0;
  color: #38464a;
  list-style: none;
  font-size: 13px;
  font-weight: 700;
}

.benefit-list li {
  display: flex;
  align-items: flex-start;
  gap: 7px;
}

.benefit-list :deep(.v-icon) {
  color: #0f8b62;
  margin-top: 1px;
}
</style>
