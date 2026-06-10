<template>
  <section v-if="items.length" class="dashboard-alerts">
    <div class="alerts-heading">
      <v-icon icon="mdi-alert-octagon-outline" size="26" />
      <div>
        <p>Alertes administrateur</p>
        <h2>Points à traiter</h2>
      </div>
    </div>

    <div class="alerts-grid">
      <NuxtLink v-for="item in items" :key="item.label" class="alert-card" :to="item.to">
        <span class="alert-icon"><v-icon :icon="item.icon" size="22" /></span>
        <strong>{{ item.count }}</strong>
        <span>{{ item.label }}</span>
      </NuxtLink>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { AdminDashboardStats } from '~/types/api';

const props = defineProps<{
  alerts: AdminDashboardStats['alerts'];
}>();

const items = computed(() =>
  [
    {
      count: props.alerts.failedPayments,
      label: 'paiements échoués',
      icon: 'mdi-credit-card-remove-outline',
      to: '/admin/payments?status=failed',
    },
    {
      count: props.alerts.pendingPayments,
      label: 'paiements en attente',
      icon: 'mdi-credit-card-clock-outline',
      to: '/admin/payments?status=pending',
    },
    {
      count: props.alerts.expiringSubscriptions,
      label: 'abonnements expirent sous 7 jours',
      icon: 'mdi-calendar-alert',
      to: '/admin/subscriptions',
    },
    {
      count: props.alerts.untreatedRequests,
      label: 'demandes sans traitement depuis 72h',
      icon: 'mdi-folder-alert-outline',
      to: '/admin/requests?status=processing',
    },
    {
      count: props.alerts.pendingPaymentRequests,
      label: 'demandes bloquées en attente de paiement',
      icon: 'mdi-cash-clock',
      to: '/admin/requests?status=pending_payment',
    },
  ].filter((item) => item.count > 0),
);
</script>

<style scoped>
.dashboard-alerts {
  display: grid;
  gap: 16px;
  padding: 18px;
  color: #ffffff;
  background: linear-gradient(135deg, #b42318 0%, #d92d20 100%);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 16px;
  box-shadow: 0 18px 48px rgba(180, 35, 24, 0.18);
}

.alerts-heading {
  display: flex;
  gap: 12px;
  align-items: center;
}

.alerts-heading p,
.alerts-heading h2 {
  margin: 0;
}

.alerts-heading p {
  opacity: 0.82;
  font-size: 12px;
  font-weight: 900;
  text-transform: uppercase;
}

.alerts-heading h2 {
  font-size: 22px;
}

.alerts-grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.alert-card {
  display: grid;
  gap: 7px;
  min-height: 132px;
  padding: 14px;
  color: #ffffff;
  text-decoration: none;
  background: rgba(255, 255, 255, 0.13);
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: 12px;
  transition: transform 160ms ease, background 160ms ease;
}

.alert-card:hover {
  transform: translateY(-2px);
  background: rgba(255, 255, 255, 0.2);
}

.alert-icon {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  background: rgba(255, 255, 255, 0.16);
  border-radius: 10px;
}

.alert-card strong {
  font-size: 30px;
  line-height: 1;
}

.alert-card span:last-child {
  font-size: 13px;
  font-weight: 800;
  line-height: 1.35;
}

@media (max-width: 1180px) {
  .alerts-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .alerts-grid {
    grid-template-columns: 1fr;
  }
}
</style>

