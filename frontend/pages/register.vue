<template>
  <section class="auth-page">
    <v-container class="py-16">
      <v-alert type="info" variant="tonal">
        La création de compte est automatique après paiement validé.
      </v-alert>
    </v-container>
  </section>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'guest' });

await navigateTo('/login', { replace: true });
</script>

<style scoped src="~/assets/styles/auth-page.css"></style>
