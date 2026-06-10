<template>
  <section class="checkout-test-page">
    <div class="checkout-test-card">
      <div class="checkout-icon">
        <v-icon icon="mdi-credit-card-check-outline" size="34" />
      </div>

      <p class="kicker">Stripe test local</p>
      <h1>Redirection checkout prête</h1>
      <p class="intro">
        Le dossier a été créé en attente de paiement et le client a été rattaché avant Stripe. Configurez une clé
        Stripe TEST réelle pour ouvrir Checkout hébergé.
      </p>

      <dl>
        <div>
          <dt>Demande</dt>
          <dd>{{ requestId || 'Non renseignée' }}</dd>
        </div>
        <div>
          <dt>Session</dt>
          <dd>{{ sessionId || 'Session mock' }}</dd>
        </div>
      </dl>

      <div class="actions">
        <v-btn color="primary" size="large" prepend-icon="mdi-home-outline" to="/">
          Accueil
        </v-btn>
        <v-btn variant="tonal" color="primary" size="large" prepend-icon="mdi-login" to="/login">
          Connexion client
        </v-btn>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const route = useRoute();
const requestId = computed(() => String(route.query.request ?? ''));
const sessionId = computed(() => String(route.query.session ?? ''));
</script>

<style scoped>
.checkout-test-page {
  display: grid;
  min-height: calc(100vh - 72px);
  padding: 48px 20px;
  place-items: center;
  background:
    linear-gradient(180deg, rgba(247, 249, 252, 0.96) 0%, #ffffff 68%),
    linear-gradient(120deg, #edf1f5 0%, #f7f8ff 50%, #eef8f4 100%);
}

.checkout-test-card {
  display: grid;
  gap: 18px;
  width: min(620px, 100%);
  padding: clamp(24px, 4vw, 38px);
  color: #38464a;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid #e0e4eb;
  border-radius: 8px;
  box-shadow: 0 24px 70px rgba(56, 70, 74, 0.1);
}

.checkout-icon {
  display: grid;
  width: 58px;
  height: 58px;
  color: #4552c6;
  place-items: center;
  background: #eef0ff;
  border-radius: 8px;
}

.kicker {
  margin: 0;
  color: #667085;
  font-size: 12px;
  font-weight: 900;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  color: #38464a;
  font-size: clamp(30px, 4vw, 44px);
  line-height: 1.08;
}

.intro {
  margin: 0;
  color: #667085;
  font-size: 16px;
  line-height: 1.7;
}

dl {
  display: grid;
  gap: 10px;
  margin: 0;
}

dl div {
  display: grid;
  gap: 4px;
  padding: 14px;
  background: #fbfcff;
  border: 1px solid #e0e4eb;
  border-radius: 8px;
}

dt {
  color: #667085;
  font-size: 12px;
  font-weight: 900;
  text-transform: uppercase;
}

dd {
  min-width: 0;
  margin: 0;
  overflow-wrap: anywhere;
  font-weight: 800;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

@media (max-width: 560px) {
  .actions {
    flex-direction: column;
  }
}
</style>
