<template>
  <section class="auth-page">
    <div class="auth-wrapper">

      <!-- LEFT -->
      <div class="auth-brand">
        <p class="auth-eyebrow">
          LEGALGO SaaS
        </p>

        <h1 class="auth-title">
          Gérez vos démarches
          <span>juridiques en ligne</span>
        </h1>

        <p class="auth-description">
          Centralisez vos créations d’entreprise, paiements,
          documents et suivis administratifs dans une seule plateforme.
        </p>

        <div class="auth-features">
          <div class="feature-item">
            <v-icon icon="mdi-shield-check-outline" />
            <span>Paiement sécurisé Stripe</span>
          </div>

          <div class="feature-item">
            <v-icon icon="mdi-file-document-outline" />
            <span>Documents générés automatiquement</span>
          </div>

          <div class="feature-item">
            <v-icon icon="mdi-clock-outline" />
            <span>Suivi des démarches en temps réel</span>
          </div>
        </div>
      </div>

      <!-- RIGHT -->
      <v-card class="auth-card" elevation="0">
        <div class="mb-8">
          <p class="auth-card-eyebrow">
            CONNEXION
          </p>

          <h2 class="auth-card-title">
            Bon retour
          </h2>

          <p class="auth-card-subtitle">
            Connectez-vous à votre espace client.
          </p>
        </div>

        <v-alert
          v-if="error"
          type="error"
          variant="tonal"
          class="mb-5"
        >
          {{ error }}
        </v-alert>

        <v-form @submit.prevent="submit">
          <v-text-field
            v-model="form.email"
            label="Adresse email"
            type="email"
            prepend-inner-icon="mdi-email-outline"
            variant="outlined"
            rounded="xl"
            class="mb-3"
          />

          <v-text-field
            v-model="form.password"
            label="Mot de passe"
            type="password"
            prepend-inner-icon="mdi-lock-outline"
            variant="outlined"
            rounded="xl"
            class="mb-5"
          />

          <div class="d-flex justify-end mb-5">
            <v-btn variant="text" size="small" color="primary" @click="forgotDialog = true">
              Mot de passe oublié ?
            </v-btn>
          </div>

          <v-btn
            block
            color="primary"
            size="x-large"
            rounded="xl"
            elevation="0"
            type="submit"
            :loading="auth.loading"
          >
            Se connecter
          </v-btn>

          <div class="auth-link">
            <span>Votre compte est créé automatiquement après paiement validé.</span>
          </div>
        </v-form>
      </v-card>
    </div>

    <v-dialog v-model="forgotDialog" max-width="520">
      <v-card rounded="lg">
        <v-card-title>Réinitialiser le mot de passe</v-card-title>
        <v-card-text>
          <v-alert v-if="forgotSuccess" type="success" variant="tonal" class="mb-4">
            Si un compte existe, un email vient d’être envoyé avec un lien sécurisé.
          </v-alert>
          <v-alert v-if="forgotError" type="error" variant="tonal" class="mb-4">
            {{ forgotError }}
          </v-alert>
          <v-text-field
            v-model="forgotEmail"
            label="Adresse email"
            type="email"
            prepend-inner-icon="mdi-email-outline"
            variant="outlined"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="forgotDialog = false">Fermer</v-btn>
          <v-btn color="primary" :loading="forgotLoading" @click="sendForgotPassword">
            Envoyer le lien
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </section>
</template>


<script setup lang="ts">
definePageMeta({
  middleware: 'guest',
});

const auth = useAuthStore();

const form = reactive({
  email: '',
  password: '',
});

const error = ref('');
const forgotDialog = ref(false);
const forgotEmail = ref('');
const forgotLoading = ref(false);
const forgotSuccess = ref(false);
const forgotError = ref('');

const submit = async () => {
  error.value = '';
  try {
    await auth.login(form);

    await navigateTo(
      auth.isAdmin ? '/admin' : '/dashboard'
    );
  } catch (err: any) {
    error.value =
      err?.data?.message ||
      'Email ou mot de passe invalide.';
  }
};

const sendForgotPassword = async () => {
  forgotError.value = '';
  forgotSuccess.value = false;
  forgotLoading.value = true;
  try {
    const api = useApi();
    await api('/auth/forgot-password', {
      method: 'POST',
      body: { email: forgotEmail.value || form.email },
    });
    forgotSuccess.value = true;
  } catch (err: any) {
    forgotError.value = err?.data?.message || 'Impossible d’envoyer le lien pour le moment.';
  } finally {
    forgotLoading.value = false;
  }
};
</script>

<style scoped src="~/assets/styles/auth-page.css"></style>
