<template>
  <aside class="payment-summary">
    <div>
      <p class="summary-kicker">Résumé</p>
      <h3>{{ service.title }}</h3>
    </div>

    <div v-if="pack" class="summary-line strong">
      <span>{{ pack.title }}</span>
      <strong>{{ servicePrice }}</strong>
    </div>

    <div v-if="pack" class="summary-line">
      <span>Prix HT</span>
      <strong>{{ priceHt }}</strong>
    </div>

    <div v-if="subscription" class="summary-line">
      <span>Domiciliation {{ subscription.formula }}</span>
      <strong>{{ subscriptionPrice }}</strong>
    </div>

    <div class="summary-line">
      <span>Frais administratifs</span>
      <strong>Inclus</strong>
    </div>

    <div class="summary-line">
      <span>Total TTC</span>
      <strong>{{ totalTtc }}</strong>
    </div>

    <v-divider />

    <div class="summary-line">
      <span>Délai estimé</span>
      <strong>{{ pack?.delayDays ?? 0 }} jour{{ (pack?.delayDays ?? 0) > 1 ? 's' : '' }}</strong>
    </div>

    <div class="answer-list">
      <div v-for="item in visibleAnswers" :key="item.label" class="answer-row">
        <span>{{ item.label }}</span>
        <strong>{{ item.value }}</strong>
      </div>
    </div>

    <v-alert color="primary" variant="tonal" density="comfortable" icon="mdi-shield-check-outline">
      Compte client préparé avant paiement pour conserver votre dossier.
    </v-alert>

    <div class="trust-list">
      <span><v-icon icon="mdi-shield-lock-outline" size="18" /> Paiement 100 % sécurisé</span>
      <span><v-icon icon="mdi-folder-check-outline" size="18" /> Accès immédiat à votre dossier</span>
      <span><v-icon icon="mdi-headset" size="18" /> Assistance téléphonique et en ligne</span>
    </div>

    <SecurePaymentBadges />

    <v-btn
      v-if="checkoutReady"
      color="primary"
      size="large"
      block
      append-icon="mdi-lock-check-outline"
      :loading="submitting"
      :disabled="requiresPack && !pack"
      @click="$emit('checkout')"
    >
      Payer en toute sécurité
    </v-btn>
  </aside>
</template>

<script setup lang="ts">
import SecurePaymentBadges from './SecurePaymentBadges.vue';
import type { DomiciliationSubscriptionChoice, LegalService, Pack, ServiceField } from '~/types/api';

const props = defineProps<{
  service: LegalService;
  pack: Pack | null;
  requiresPack?: boolean;
  subscription?: DomiciliationSubscriptionChoice | null;
  answers: Record<string, unknown>;
  checkoutReady?: boolean;
  submitting?: boolean;
}>();

defineEmits<{
  checkout: [];
}>();

const amount = computed(() => Number(props.pack?.price ?? 0));
const subscriptionAmount = computed(() => Number(props.subscription?.amountHt ?? 0));
const priceHt = computed(() => formatCurrency(amount.value / 1.2));
const subscriptionPrice = computed(() => formatCurrency(subscriptionAmount.value));
const servicePrice = computed(() => formatCurrency(amount.value));
const totalTtc = computed(() => formatCurrency(amount.value + subscriptionAmount.value));

function formatCurrency(value: number) {
  return value.toLocaleString('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
  });
}

const fieldMap = computed(() => {
  const entries = props.service.steps.flatMap((step) => step.fields.map((field: ServiceField) => [field.fieldName, field]));
  return new Map(entries as [string, ServiceField][]);
});

const visibleAnswers = computed(() =>
  Object.entries(props.answers)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .slice(0, 6)
    .map(([key, value]) => ({
      label: fieldMap.value.get(key)?.fieldLabel ?? formatFieldLabel(key),
      value: Array.isArray(value) ? value.join(', ') : String(value),
    })),
);
</script>

<style scoped>
.payment-summary {
  display: grid;
  gap: 14px;
  padding: 20px;
  width: 100%;
  min-width: 0;
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(215, 220, 229, 0.9);
  border-radius: 8px;
  position: sticky;
  top: 92px;
  box-shadow: 0 18px 44px rgba(56, 70, 74, 0.08);
  backdrop-filter: blur(12px);
}

.summary-kicker {
  margin: 0 0 6px;
  color: #667085;
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
}

h3 {
  margin: 0;
  color: #38464a;
  font-size: 19px;
  line-height: 1.25;
}

.summary-line,
.answer-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 14px;
}

.summary-line span,
.answer-row span {
  color: #667085;
}

.summary-line strong,
.answer-row strong {
  color: #38464a;
  text-align: right;
}

.summary-line.strong strong {
  color: #4552c6;
  font-size: 20px;
}

.answer-list {
  display: grid;
  gap: 8px;
  max-height: 170px;
  overflow: auto;
  padding-right: 2px;
}

.trust-list {
  display: grid;
  gap: 8px;
  color: #38464a;
  font-size: 12px;
  font-weight: 700;
}

.trust-list span {
  display: flex;
  align-items: center;
  gap: 8px;
}

.trust-list :deep(.v-icon) {
  color: #4552c6;
}

@media (max-width: 1040px) {
  .payment-summary {
    position: static;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .payment-summary > * {
    min-width: 0;
  }
}

@media (max-width: 680px) {
  .payment-summary {
    grid-template-columns: 1fr;
  }
}
</style>
