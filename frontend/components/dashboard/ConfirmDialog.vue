<template>
  <v-dialog :model-value="modelValue" max-width="460" @update:model-value="$emit('cancel')">
    <v-card rounded="lg">
      <v-card-title class="text-h6 font-weight-bold">{{ title }}</v-card-title>
      <v-card-text class="text-body-2 text-medium-emphasis">{{ message }}</v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="$emit('cancel')">{{ cancelText }}</v-btn>
        <v-btn color="primary" variant="flat" @click="$emit('confirm')">{{ confirmText }}</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
defineProps<{
  modelValue: boolean;
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
}>();

defineEmits<{
  confirm: [];
  cancel: [];
}>();
</script>
