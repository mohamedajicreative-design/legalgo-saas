<template>
  <v-app>
    <v-app-bar
      class="main-navbar"
      flat
      height="80"
    >
      <div class="navbar-container">

        <!-- LOGO -->
        <NuxtLink
          to="/"
          class="brand"
        >
          <img
            src="/legalgo-logo.png"
            alt="LegalGo"
          >
        </NuxtLink>

        <v-spacer />

        <!-- DESKTOP MENU -->
        <div class="desktop-menu">
          <v-btn
            variant="text"
            to="/creation-entreprise"
          >
            Création
          </v-btn>

          <v-btn
            variant="text"
            to="/domiciliation"
          >
            Domiciliation
          </v-btn>

          <v-btn
            variant="text"
            to="/modification-statuts"
          >
            Modifications
          </v-btn>

          <template v-if="auth.isAuthenticated">
            <v-menu>
              <template #activator="{ props }">
                <v-btn icon variant="tonal" color="primary" class="ml-3" v-bind="props">
                  <v-icon icon="mdi-account-circle-outline" />
                </v-btn>
              </template>

              <v-list min-width="210">
                <v-list-item
                  title="Dashboard"
                  prepend-icon="mdi-view-dashboard-outline"
                  :to="auth.isAdmin ? '/admin' : '/dashboard'"
                />
                <v-list-item
                  v-if="!auth.isAdmin"
                  title="Mes demandes"
                  prepend-icon="mdi-file-document-outline"
                  to="/dashboard/requests"
                />
                <v-list-item
                  title="Déconnexion"
                  prepend-icon="mdi-logout"
                  @click="logout"
                />
              </v-list>
            </v-menu>
          </template>

          <template v-else>
            <v-btn
              variant="tonal"
              to="/login"
            >
              Connexion
            </v-btn>

            <v-btn
              color="primary"
              class="start-btn"
              to="/creation-entreprise"
            >
              Démarrer
            </v-btn>
          </template>
        </div>

        <!-- MOBILE MENU -->
        <v-btn
          icon
          variant="text"
          class="mobile-toggle"
          @click="drawer = true"
        >
          <v-icon>mdi-menu</v-icon>
        </v-btn>
      </div>
    </v-app-bar>

    <!-- MOBILE DRAWER -->
    <v-navigation-drawer
      v-model="drawer"
      temporary
      location="right"
    >
      <div class="mobile-menu-content">

        <NuxtLink
          to="/creation-entreprise"
          class="mobile-link"
          @click="drawer = false"
        >
          Création
        </NuxtLink>

        <NuxtLink
          to="/domiciliation"
          class="mobile-link"
          @click="drawer = false"
        >
          Domiciliation
        </NuxtLink>

        <NuxtLink
          to="/modification-statuts"
          class="mobile-link"
          @click="drawer = false"
        >
          Modifications
        </NuxtLink>

        <template v-if="auth.isAuthenticated">
          <NuxtLink
            :to="auth.isAdmin ? '/admin' : '/dashboard'"
            class="mobile-link"
            @click="drawer = false"
          >
            Dashboard
          </NuxtLink>

          <v-btn
            color="error"
            variant="tonal"
            block
            class="mt-4"
            @click="logout"
          >
            Déconnexion
          </v-btn>
        </template>

        <template v-else>
          <NuxtLink
            to="/login"
            class="mobile-link"
            @click="drawer = false"
          >
            Connexion
          </NuxtLink>

          <v-btn
            color="primary"
            block
            class="mt-4"
            to="/creation-entreprise"
          >
            Démarrer
          </v-btn>
        </template>

      </div>
    </v-navigation-drawer>

    <v-main>
      <slot />
    </v-main>
  </v-app>
</template>

<script setup lang="ts">
const auth = useAuthStore();

const drawer = ref(false);

const logout = async () => {
  await auth.logout(true, '/');
};
</script>
