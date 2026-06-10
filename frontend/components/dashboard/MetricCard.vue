<template>
  <v-card class="metric pa-5 soft-panel">
    <div class="d-flex align-center">
      <v-avatar color="primary" variant="tonal" rounded="sm">
        <v-icon :icon="icon" />
      </v-avatar>
      <v-spacer />
      <span class="text-caption text-medium-emphasis">{{ label }}</span>
    </div>
    <p class="text-h5 mt-4 mb-0">{{ value }}</p>
  </v-card>
</template>

<script setup lang="ts">
defineProps<{
  icon: string;
  label: string;
  value: string | number;
}>();
</script>

