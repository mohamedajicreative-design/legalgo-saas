<template>
  <section class="payment-success-page">
    <div class="success-shell">
      <div class="success-panel">
        <div class="success-icon" :class="{ pending: loading || status === 'pending', error: status === 'error' }">
          <v-progress-circular v-if="loading" indeterminate color="primary" size="28" width="3" />
          <v-icon v-else-if="status === 'error'" icon="mdi-alert-circle-outline" size="34" />
          <v-icon v-else icon="mdi-check-circle-outline" size="34" />
        </div>

        <p class="success-kicker">Paiement Stripe TEST</p>
        <h1>{{ title }}</h1>
        <p class="success-intro">
          {{ intro }}
        </p>

        <div class="success-list">
          <div>
            <v-icon icon="mdi-credit-card-check-outline" />
            <span>Paiement confirmé.</span>
          </div>
          <div>
            <v-icon icon="mdi-folder-check-outline" />
            <span>{{ registeredLabel }}</span>
          </div>
          <div>
            <v-icon icon="mdi-email-check-outline" />
            <span>Email envoyé au client.</span>
          </div>
          <div>
            <v-icon icon="mdi-headset" />
            <span>Notre équipe vous contactera sous 24-48h.</span>
          </div>
        </div>

        <v-alert v-if="error" type="warning" variant="tonal">
          {{ error }}
        </v-alert>
      </div>

      <LoginInlinePanel :email="customerEmail" />
    </div>
  </section>
</template>

<script setup lang="ts">
import LoginInlinePanel from '~/components/auth/LoginInlinePanel.vue';
import { legalGoApi } from '~/services/api';

const route = useRoute();
const loading = ref(true);
const status = ref<'pending' | 'confirmed' | 'error'>('pending');
const error = ref('');
const customerEmail = ref('');
const subscriptionOnly = ref(false);

const title = computed(() => (status.value === 'error' ? 'Confirmation en attente' : 'Merci, votre paiement est confirmé'));
const registeredLabel = computed(() => (subscriptionOnly.value ? 'Abonnement bien enregistré.' : 'Demande bien enregistrée.'));
const intro = computed(() =>
  status.value === 'error'
    ? 'Votre retour Stripe a bien été reçu. Si le statut ne se met pas à jour immédiatement, le webhook Stripe finalisera la confirmation.'
    : subscriptionOnly.value
      ? 'Votre abonnement de domiciliation LegalGo est lancé. Vous pouvez vous connecter à votre espace client dès que votre mot de passe est défini.'
      : 'Votre dossier LegalGo est lancé. Vous pouvez vous connecter à votre espace client dès que votre mot de passe est défini.',
);

onMounted(async () => {
  const sessionId = String(route.query.session_id || route.query.session || '');
  if (!sessionId) {
    loading.value = false;
    status.value = 'error';
    error.value = 'Session Stripe introuvable dans l’URL de retour.';
    return;
  }

  try {
    const result = await legalGoApi().confirmStripeSession(sessionId);
    status.value = result.paymentStatus === 'paid' ? 'confirmed' : 'pending';
    subscriptionOnly.value = Boolean(result.subscription && !result.request);
    const request = result.request as { customerEmail?: string; user?: { email?: string } } | undefined;
    const subscription = result.subscription as { user?: { email?: string } } | undefined;
    customerEmail.value = request?.customerEmail || request?.user?.email || subscription?.user?.email || '';
  } catch (err: any) {
    status.value = 'error';
    error.value = err?.data?.message || 'La confirmation Stripe n’est pas encore disponible.';
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.payment-success-page {
  min-height: calc(100vh - 72px);
  padding: clamp(32px, 5vw, 72px) 20px;
  background:
    linear-gradient(180deg, rgba(247, 249, 252, 0.96) 0%, #ffffff 68%),
    linear-gradient(120deg, #edf1f5 0%, #f8fbff 48%, #eef8f4 100%);
}

.success-shell {
  display: grid;
  gap: 22px;
  width: min(1120px, 100%);
  margin: 0 auto;
  align-items: start;
  grid-template-columns: minmax(0, 1.2fr) minmax(320px, 420px);
}

.success-panel {
  display: grid;
  gap: 18px;
  padding: clamp(24px, 4vw, 42px);
  color: #38464a;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid #e0e4eb;
  border-radius: 8px;
  box-shadow: 0 24px 70px rgba(56, 70, 74, 0.1);
}

.success-icon {
  display: grid;
  width: 62px;
  height: 62px;
  color: #177245;
  place-items: center;
  background: #ecfdf3;
  border-radius: 8px;
}

.success-icon.pending {
  color: #4552c6;
  background: #eef0ff;
}

.success-icon.error {
  color: #b54708;
  background: #fff7ed;
}

.success-kicker {
  margin: 0;
  color: #4552c6;
  font-size: 12px;
  font-weight: 900;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  color: #38464a;
  font-size: clamp(34px, 4.8vw, 56px);
  line-height: 1.04;
}

.success-intro {
  max-width: 680px;
  margin: 0;
  color: #667085;
  font-size: 17px;
  line-height: 1.7;
}

.success-list {
  display: grid;
  gap: 10px;
}

.success-list div {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 14px;
  background: #fbfcff;
  border: 1px solid #e0e4eb;
  border-radius: 8px;
  color: #38464a;
  font-weight: 800;
}

.success-list :deep(.v-icon) {
  color: #4552c6;
}

@media (max-width: 900px) {
  .success-shell {
    grid-template-columns: 1fr;
  }
}
</style>
