<template>
  <section>
    <div class="notifications-header">
      <div>
        <p class="eyebrow">Administration</p>
        <h1>Notifications</h1>
      </div>
      <v-btn color="primary" variant="tonal" :disabled="!notifications.unreadCount" @click="notifications.markAllAsRead()">
        Tout marquer comme lu
      </v-btn>
    </div>

    <v-btn-toggle v-model="filter" mandatory density="comfortable" class="mb-5">
      <v-btn value="all">Toutes</v-btn>
      <v-btn value="unread">Non lues</v-btn>
      <v-btn value="read">Lues</v-btn>
    </v-btn-toggle>

    <v-progress-linear v-if="notifications.loading" indeterminate color="primary" rounded class="mb-4" />

    <div v-if="filteredNotifications.length" class="notifications-list">
      <article v-for="notification in filteredNotifications" :key="notification.id" class="notification-card">
        <div class="notification-icon">
          <v-icon :icon="notificationIcon(notification.type)" />
        </div>
        <div class="notification-body">
          <div class="notification-title-row">
            <h2>{{ notification.title }}</h2>
            <v-chip v-if="!notification.readAt" size="x-small" color="primary" variant="tonal">Non lu</v-chip>
          </div>
          <p>{{ notification.message }}</p>
          <div class="notification-meta">
            <span>{{ formatDate(notification.createdAt) }}</span>
            <NuxtLink v-if="notification.requestId" :to="`/admin/requests?search=${notification.request?.reference || notification.requestId}`">
              Voir la demande
            </NuxtLink>
          </div>
        </div>
        <v-btn
          v-if="!notification.readAt"
          size="small"
          variant="text"
          color="primary"
          @click="notifications.markAsRead(notification.id)"
        >
          Marquer comme lu
        </v-btn>
      </article>
    </div>

    <div v-else class="empty-state">
      <v-icon icon="mdi-bell-outline" size="40" />
      <p>Aucune notification pour le moment.</p>
    </div>
  </section>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' });

const notifications = useNotificationsStore();
const filter = ref<'all' | 'unread' | 'read'>('all');

await notifications.fetchNotifications('admin');

const filteredNotifications = computed(() => {
  if (filter.value === 'unread') return notifications.notifications.filter((notification) => !notification.readAt);
  if (filter.value === 'read') return notifications.notifications.filter((notification) => notification.readAt);
  return notifications.notifications;
});

const notificationIcon = (type: string) =>
  ({
    request_created: 'mdi-file-plus-outline',
    payment_confirmed: 'mdi-credit-card-check-outline',
    payment_failed: 'mdi-credit-card-remove-outline',
    document_uploaded: 'mdi-file-upload-outline',
    subscription_created: 'mdi-calendar-check-outline',
    email_failed: 'mdi-email-alert-outline',
  })[type] ?? 'mdi-bell-outline';

const formatDate = (value: string) => new Date(value).toLocaleString('fr-FR');
</script>

<style scoped>
.notifications-header {
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22px;
}

.eyebrow {
  margin: 0 0 4px;
  color: #4552c6;
  font-size: 0.78rem;
  font-weight: 800;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  color: #38464a;
  font-size: 2rem;
}

.notifications-list {
  display: grid;
  gap: 14px;
}

.notification-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 14px;
  align-items: flex-start;
  padding: 18px;
  border: 1px solid #e0e4eb;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.06);
}

.notification-icon {
  display: grid;
  width: 42px;
  height: 42px;
  color: #4552c6;
  place-items: center;
  border-radius: 12px;
  background: #eef0ff;
}

.notification-title-row {
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
}

.notification-title-row h2 {
  margin: 0;
  color: #38464a;
  font-size: 1rem;
}

.notification-body p {
  margin: 6px 0 10px;
  color: #5d6b73;
}

.notification-meta {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  color: #7b8790;
  font-size: 0.85rem;
}

.notification-meta a {
  color: #4552c6;
  font-weight: 700;
  text-decoration: none;
}

.empty-state {
  display: grid;
  min-height: 260px;
  color: #667085;
  place-items: center;
  text-align: center;
}

@media (max-width: 720px) {
  .notifications-header,
  .notification-card {
    grid-template-columns: 1fr;
  }

  .notifications-header {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
