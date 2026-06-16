<template>
  <v-app>
    <aside class="admin-sidebar">

      <!-- LOGO -->
      <div class="admin-logo">
        <NuxtLink to="/admin">
          <img
            src="/legalgo-logo.png"
            alt="LegalGo"
          >
        </NuxtLink>
      </div>

      <!-- MENU -->
      <nav class="admin-menu">
        <NuxtLink
          to="/admin"
          class="menu-item"
        >
          <v-icon>mdi-view-dashboard</v-icon>
          Dashboard
        </NuxtLink>

        <NuxtLink
          to="/admin/users"
          class="menu-item"
        >
          <v-icon>mdi-account-group-outline</v-icon>
          Utilisateurs
        </NuxtLink>

        <NuxtLink
          to="/admin/requests"
          class="menu-item"
        >
          <v-icon>mdi-file-document-outline</v-icon>
          Demandes
        </NuxtLink>

        <NuxtLink
          to="/admin/payments"
          class="menu-item"
        >
          <v-icon>mdi-credit-card-outline</v-icon>
          Paiements
        </NuxtLink>

        <NuxtLink
          to="/admin/services"
          class="menu-item"
        >
          <v-icon>mdi-briefcase-outline</v-icon>
          Services
        </NuxtLink>

        <NuxtLink
          to="/admin/packs"
          class="menu-item"
        >
          <v-icon>mdi-package-variant</v-icon>
          Packs
        </NuxtLink>

        <NuxtLink
          to="/admin/subscriptions"
          class="menu-item"
        >
          <v-icon>mdi-calendar-sync</v-icon>
          Abonnements
        </NuxtLink>

        <NuxtLink
          to="/admin/notifications"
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
      </nav>

      <!-- USER -->
      <div class="admin-user">
        <v-avatar
          size="42"
          color="primary"
        >
          {{ initials }}
        </v-avatar>

        <div class="admin-user-info">
          <strong>
            {{ auth.user?.email }}
          </strong>

          <span>
            Administrateur
          </span>
        </div>
      </div>

      <!-- FOOTER -->
      <div class="admin-footer">
        <v-btn
          block
          color="error"
          variant="tonal"
          prepend-icon="mdi-logout"
          @click="logout"
        >
          Déconnexion
        </v-btn>

        <div class="admin-version">
          LegalGo Admin v2.0
        </div>
      </div>
    </aside>

    <main class="admin-content">

      <!-- HEADER -->
      <header class="admin-header">
        <div>
          <h2>Administration LegalGo</h2>

          <span>
            Gestion complète de la plateforme
          </span>
        </div>

        <v-menu>
          <template #activator="{ props }">
            <v-btn
              icon
              v-bind="props"
            >
              <v-avatar color="primary">
                {{ initials }}
              </v-avatar>
            </v-btn>
          </template>

          <v-list>
            <v-list-item
              title="Retour au site"
              prepend-icon="mdi-home-outline"
              to="/"
            />

            <v-list-item
              title="Profil admin"
              prepend-icon="mdi-account-cog-outline"
              @click="openProfile"
            />

            <v-list-item
              title="Déconnexion"
              prepend-icon="mdi-logout"
              @click="logout"
            />
          </v-list>
        </v-menu>
      </header>

      <div class="admin-page">
        <slot />
      </div>
    </main>

    <v-dialog v-model="profileDialog" max-width="620">
      <v-card rounded="lg">
        <v-card-title>Profil administrateur</v-card-title>
        <v-card-text>
          <v-form id="admin-profile-form" @submit.prevent="saveAdminProfile">
          <v-alert v-if="profileSuccess" type="success" variant="tonal" class="mb-4">
            Profil mis à jour.
          </v-alert>
          <v-alert v-if="profileError" type="error" variant="tonal" class="mb-4">
            {{ profileError }}
          </v-alert>
          <v-row>
            <v-col cols="12" md="6">
              <v-text-field v-model="profileForm.firstname" label="Prénom" variant="outlined" />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="profileForm.lastname" label="Nom" variant="outlined" />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="profileForm.email" label="Email" type="email" variant="outlined" />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="profileForm.phone" label="Téléphone" variant="outlined" />
            </v-col>
            <v-col cols="12">
              <v-text-field
                v-model="profileForm.password"
                label="Nouveau mot de passe"
                type="password"
                variant="outlined"
                hint="Laissez vide pour conserver le mot de passe actuel."
                persistent-hint
              />
            </v-col>
          </v-row>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" :disabled="profileLoading" @click="profileDialog = false">Fermer</v-btn>
          <v-btn
            color="primary"
            type="submit"
            form="admin-profile-form"
            :loading="profileLoading"
          >
            Enregistrer
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <ConfirmDialog
      :model-value="confirmDialog.open.value"
      :title="confirmDialog.options.title"
      :message="confirmDialog.options.message"
      :confirm-text="confirmDialog.options.confirmText"
      :cancel-text="confirmDialog.options.cancelText"
      @confirm="confirmDialog.answer(true)"
      @cancel="confirmDialog.answer(false)"
    />
  </v-app>
</template>

<script setup lang="ts">
const auth = useAuthStore();
const notifications = useNotificationsStore();
const profileDialog = ref(false);
const confirmDialog = useConfirmDialog();
const profileLoading = ref(false);
const profileSuccess = ref(false);
const profileError = ref('');
const profileForm = reactive({
  firstname: '',
  lastname: '',
  email: '',
  phone: '',
  password: '',
});

await notifications.fetchNotifications('admin');

const initials = computed(() => {
  const email = auth.user?.email || 'AD';
  return email.substring(0, 2).toUpperCase();
});

const logout = async () => {
  await auth.logout();
};

const openProfile = () => {
  const profile = auth.user?.profiles?.find((item) => item.profileType === 'individual' && item.individualProfile);
  profileForm.firstname = profile?.individualProfile?.firstname ?? '';
  profileForm.lastname = profile?.individualProfile?.lastname ?? '';
  profileForm.email = auth.user?.email ?? '';
  profileForm.phone = auth.user?.phone ?? '';
  profileForm.password = '';
  profileSuccess.value = false;
  profileError.value = '';
  profileDialog.value = true;
};

const saveAdminProfile = async () => {
  if (profileLoading.value) return;

  profileLoading.value = true;
  profileSuccess.value = false;
  profileError.value = '';

  const password = profileForm.password.trim();

  try {
    const api = useApi();
    const response = await api('/admin/profile', {
      method: 'PUT',
      body: {
        firstname: profileForm.firstname.trim(),
        lastname: profileForm.lastname.trim(),
        email: profileForm.email.trim(),
        phone: profileForm.phone.trim() || null,
        ...(password ? { password } : {}),
      },
    }) as { data: typeof auth.user };
    if (response.data) {
      auth.user = response.data;
      auth.persist();
      profileForm.password = '';
    }
    profileSuccess.value = true;
  } catch (err: any) {
    const message = Array.isArray(err?.data?.message)
      ? err.data.message.join(', ')
      : err?.data?.message;
    profileError.value = message || 'Impossible de mettre à jour le profil.';
  } finally {
    profileLoading.value = false;
  }
};
</script>

<style scoped src="~/assets/styles/admin.css"></style>
