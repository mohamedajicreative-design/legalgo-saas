<template>
  <v-app>
    <!-- MOBILE DRAWER -->
    <v-navigation-drawer
      v-model="drawer"
      temporary
      location="left"
      class="mobile-sidebar"
    >
      <div class="sidebar-logo">
        <NuxtLink to="/dashboard">
          <img
            src="/legalgo-logo.png"
            alt="LegalGo"
          >
        </NuxtLink>
      </div>

      <nav class="sidebar-menu">
        <NuxtLink to="/dashboard" class="menu-item" @click="drawer = false">
          <v-icon>mdi-view-dashboard-outline</v-icon>
          Tableau de bord
        </NuxtLink>

        <NuxtLink to="/dashboard/requests" class="menu-item" @click="drawer = false">
          <div class="menu-content">
            <div class="menu-left">
              <v-icon>mdi-folder-outline</v-icon>
              Mes demandes
            </div>

            <v-chip
              size="x-small"
              color="primary"
            >
              {{ requests.requests.length }}
            </v-chip>
          </div>
        </NuxtLink>

        <NuxtLink to="/dashboard/payments" class="menu-item" @click="drawer = false">
          <v-icon>mdi-credit-card-outline</v-icon>
          Paiements
        </NuxtLink>

        <NuxtLink to="/dashboard/documents" class="menu-item" @click="drawer = false">
          <v-icon>mdi-file-document-multiple-outline</v-icon>
          Mes documents
        </NuxtLink>

        <NuxtLink to="/dashboard/notifications" class="menu-item" @click="drawer = false">
          <div class="menu-content">
            <div class="menu-left">
              <v-icon>mdi-bell-outline</v-icon>
              Notifications
            </div>
            <v-chip v-if="notifications.unreadCount" size="x-small" color="error">
              {{ notifications.unreadCount }}
            </v-chip>
          </div>
        </NuxtLink>

        <NuxtLink to="/dashboard/subscriptions" class="menu-item" @click="drawer = false">
          <v-icon>mdi-calendar-sync-outline</v-icon>
          Mes abonnements
        </NuxtLink>

        <NuxtLink to="/dashboard/profile" class="menu-item" @click="drawer = false">
          <v-icon>mdi-account-outline</v-icon>
          Profil
        </NuxtLink>
      </nav>
    </v-navigation-drawer>

    <!-- DESKTOP SIDEBAR -->
    <aside class="sidebar desktop-sidebar">
      <div class="sidebar-logo">
        <NuxtLink to="/dashboard">
          <img
            src="/legalgo-logo.png"
            alt="LegalGo"
          >
        </NuxtLink>
      </div>

      <nav class="sidebar-menu">
        <NuxtLink
          to="/dashboard"
          class="menu-item"
        >
          <v-icon>mdi-view-dashboard-outline</v-icon>
          Tableau de bord
        </NuxtLink>

        <NuxtLink
          to="/dashboard/requests"
          class="menu-item"
        >
          <div class="menu-content">
            <div class="menu-left">
              <v-icon>mdi-folder-outline</v-icon>
              Mes demandes
            </div>

            <v-chip
              size="x-small"
              color="primary"
            >
              {{ requests.requests.length }}
            </v-chip>
          </div>
        </NuxtLink>

        <NuxtLink
          to="/dashboard/payments"
          class="menu-item"
        >
          <v-icon>mdi-credit-card-outline</v-icon>
          Paiements
        </NuxtLink>

        <NuxtLink
          to="/dashboard/documents"
          class="menu-item"
        >
          <v-icon>mdi-file-document-multiple-outline</v-icon>
          Mes documents
        </NuxtLink>

        <NuxtLink
          to="/dashboard/notifications"
          class="menu-item"
        >
          <div class="menu-content">
            <div class="menu-left">
              <v-icon>mdi-bell-outline</v-icon>
              Notifications
            </div>
            <v-chip v-if="notifications.unreadCount" size="x-small" color="error">
              {{ notifications.unreadCount }}
            </v-chip>
          </div>
        </NuxtLink>

        <NuxtLink
          to="/dashboard/subscriptions"
          class="menu-item"
        >
          <v-icon>mdi-calendar-sync-outline</v-icon>
          Mes abonnements
        </NuxtLink>

        <NuxtLink
          to="/dashboard/profile"
          class="menu-item"
        >
          <v-icon>mdi-account-outline</v-icon>
          Profil
        </NuxtLink>
      </nav>

      <div class="user-card">
        <div class="avatar-wrapper">
          <v-avatar
            size="42"
            color="primary"
          >
            {{ initials }}
          </v-avatar>

          <span class="status-dot"></span>
        </div>

        <div class="user-info">
          <strong>{{ auth.user?.email }}</strong>
          <span>Client LegalGo</span>
        </div>
      </div>

      <div class="sidebar-footer">
        <v-btn
          block
          variant="tonal"
          color="error"
          prepend-icon="mdi-logout"
          @click="logout"
        >
          Déconnexion
        </v-btn>

        <div class="sidebar-version">
          © 2026 LegalGo
        </div>
      </div>
    </aside>

    <main class="dashboard-content">
      <header class="dashboard-header">
        <div class="header-left">
          <v-btn
            icon
            variant="text"
            class="mobile-menu"
            @click="drawer = true"
          >
            <v-icon>mdi-menu</v-icon>
          </v-btn>

          <div>
            <h2>
              Bonjour {{ auth.user?.email?.split('@')[0] }}
            </h2>

            <span>
              Bienvenue dans votre espace client LegalGo
            </span>
          </div>
        </div>

        <v-avatar
          size="46"
          color="primary"
        >
          {{ initials }}
        </v-avatar>
      </header>

      <div class="dashboard-page">
        <slot />
      </div>
    </main>

    <FloatingPhoneButton />
  </v-app>
</template>

<script setup lang="ts">
const drawer = ref(false);

const auth = useAuthStore();
const requests = useRequestsStore();
const notifications = useNotificationsStore();

await requests.fetchMine();
await notifications.fetchNotifications('client');

const initials = computed(() => {
  const email = auth.user?.email || 'LG';
  return email.substring(0, 2).toUpperCase();
});

const logout = async () => {
  await auth.logout();
  await navigateTo('/login');
};
</script>
