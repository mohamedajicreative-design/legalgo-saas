<template>
  <section class="auth-page">
    <div class="auth-wrapper">
      <div class="auth-brand">
        <p class="auth-eyebrow">LEGALGO SaaS</p>
        <h1 class="auth-title">
          Créez votre mot de passe
          <span>en toute sécurité</span>
        </h1>
        <p class="auth-description">
          Ce lien sécurisé permet d’activer ou de réinitialiser l’accès à votre espace client.
        </p>
      </div>

      <v-card class="auth-card" elevation="0">
        <div class="mb-8">
          <p class="auth-card-eyebrow">ACCÈS CLIENT</p>
          <h2 class="auth-card-title">Nouveau mot de passe</h2>
          <p class="auth-card-subtitle">Choisissez un mot de passe d’au moins 8 caractères.</p>
        </div>

        <v-alert v-if="error" type="error" variant="tonal" class="mb-5">
          {{ error }}
        </v-alert>
        <v-alert v-if="success" type="success" variant="tonal" class="mb-5">
          Votre mot de passe est enregistré. Vous pouvez maintenant vous connecter.
        </v-alert>

        <v-form @submit.prevent="submit">
          <v-text-field
            v-model="password"
            label="Mot de passe"
            type="password"
            prepend-inner-icon="mdi-lock-outline"
            variant="outlined"
            rounded="xl"
            class="mb-3"
          />
          <v-text-field
            v-model="confirmPassword"
            label="Confirmer le mot de passe"
            type="password"
            prepend-inner-icon="mdi-lock-check-outline"
            variant="outlined"
            rounded="xl"
            class="mb-5"
          />
          <v-btn block color="primary" size="x-large" rounded="xl" elevation="0" type="submit" :loading="loading">
            Enregistrer
          </v-btn>
          <div class="auth-link">
            <NuxtLink to="/login">Retour à la connexion</NuxtLink>
          </div>
        </v-form>
      </v-card>
    </div>
  </section>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'guest' });

const route = useRoute();
const token = computed(() => String(route.query.token ?? ''));
const password = ref('');
const confirmPassword = ref('');
const loading = ref(false);
const error = ref('');
const success = ref(false);

const submit = async () => {
  error.value = '';
  success.value = false;

  if (!token.value) {
    error.value = 'Lien de réinitialisation invalide.';
    return;
  }
  if (password.value.length < 8) {
    error.value = 'Le mot de passe doit contenir au moins 8 caractères.';
    return;
  }
  if (password.value !== confirmPassword.value) {
    error.value = 'Les mots de passe ne correspondent pas.';
    return;
  }

  loading.value = true;
  try {
    const api = useApi();
    await api('/auth/reset-password', {
      method: 'POST',
      body: { token: token.value, password: password.value },
    });
    success.value = true;
    password.value = '';
    confirmPassword.value = '';
  } catch (err: any) {
    error.value = err?.data?.message || 'Le lien est invalide ou expiré.';
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped src="~/assets/styles/auth-page.css"></style>
