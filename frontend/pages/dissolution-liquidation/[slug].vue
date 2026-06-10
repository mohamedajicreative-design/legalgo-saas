<template>
  <DynamicStepper :slug="slug" context="dissolution-liquidation" />
</template>

<script setup lang="ts">
import DynamicStepper from '~/components/legalgo/DynamicStepper.vue';

const route = useRoute();
const slug = computed(() => String(route.params.slug));
</script>
