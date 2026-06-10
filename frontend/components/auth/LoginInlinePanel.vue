<template>
  <v-card class="login-inline-panel" elevation="0">
    <div class="login-inline-heading">
      <p>Connexion client</p>
      <h2>Accéder à mon dossier</h2>
      <span>Connectez-vous avec le mot de passe défini depuis l’email LegalGo.</span>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">
      {{ error }}
    </v-alert>

    <v-form @submit.prevent="submit">
      <v-text-field
        v-model="form.email"
        label="Adresse email"
        type="email"
        prepend-inner-icon="mdi-email-outline"
        variant="outlined"
        color="primary"
      />
      <v-text-field
        v-model="form.password"
        label="Mot de passe"
        type="password"
        prepend-inner-icon="mdi-lock-outline"
        variant="outlined"
        color="primary"
      />
      <v-btn block color="primary" size="large" type="submit" :loading="auth.loading">
        Se connecter
      </v-btn>
    </v-form>
  </v-card>
</template>

<script setup lang="ts">
const props = defineProps<{
  email?: string;
}>();

const auth = useAuthStore();
const error = ref('');
const form = reactive({
  email: props.email ?? '',
  password: '',
});

watch(
  () => props.email,
  (email) => {
    if (email && !form.email) {
      form.email = email;
    }
  },
);

const submit = async () => {
  error.value = '';
  try {
    await auth.login(form);
    await navigateTo(auth.isAdmin ? '/admin' : '/dashboard/requests');
  } catch (err: any) {
    error.value = err?.data?.message || 'Email ou mot de passe invalide.';
  }
};
</script>

<style scoped>
.login-inline-panel {
  display: grid;
  gap: 18px;
  padding: clamp(20px, 3vw, 28px);
  background: #ffffff;
  border: 1px solid #e0e4eb;
  border-radius: 8px;
  box-shadow: 0 18px 48px rgba(56, 70, 74, 0.08);
}

.login-inline-heading {
  display: grid;
  gap: 6px;
}

.login-inline-heading p {
  margin: 0;
  color: #4552c6;
  font-size: 12px;
  font-weight: 900;
  text-transform: uppercase;
}

.login-inline-heading h2 {
  margin: 0;
  color: #38464a;
  font-size: 24px;
}

.login-inline-heading span {
  color: #667085;
  line-height: 1.55;
}
</style>
