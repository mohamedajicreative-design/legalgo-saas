<template>
  <button type="button" class="choice-card" :class="{ selected }" @click="$emit('select')">
    <span class="choice-icon">
      <v-icon :icon="icon || 'mdi-check-circle-outline'" size="24" />
    </span>
    <strong>{{ title }}</strong>
    <span v-if="description" class="choice-description">{{ description }}</span>
    <span v-if="badge" class="choice-badge">{{ badge }}</span>
  </button>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  description?: string;
  icon?: string;
  badge?: string;
  selected: boolean;
}>();

defineEmits<{
  select: [];
}>();
</script>

<style scoped>
.choice-card {
  display: grid;
  align-content: start;
  justify-items: start;
  gap: 9px;
  min-height: 132px;
  height: 100%;
  padding: 18px;
  color: #38464a;
  text-align: left;
  background: linear-gradient(180deg, #ffffff 0%, #f8f9fc 100%);
  border: 1px solid rgba(215, 220, 229, 0.92);
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease, background 160ms ease;
}

.choice-card:hover,
.choice-card.selected {
  border-color: #4552c6;
  box-shadow: 0 18px 44px rgba(69, 82, 198, 0.14);
  transform: translateY(-2px);
}

.choice-card.selected {
  background: linear-gradient(180deg, #ffffff 0%, #f3f5ff 100%);
}

.choice-icon {
  display: grid;
  width: 40px;
  height: 40px;
  color: #4552c6;
  place-items: center;
  background: #eef0ff;
  border-radius: 999px;
}

.choice-card strong {
  line-height: 1.25;
}

.choice-description {
  color: #667085;
  font-size: 13px;
  line-height: 1.45;
}

.choice-badge {
  padding: 5px 10px;
  color: #4552c6;
  background: #eef0ff;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
}
</style>
