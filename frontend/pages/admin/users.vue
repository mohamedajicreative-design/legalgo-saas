<template>
  <div>
    <div class="page-header">
      <div>
        <p class="page-eyebrow">Administration</p>
        <h1 class="page-title">Utilisateurs</h1>
      </div>
    </div>

    <AdminFiltersBar
      v-model="filterValues"
      v-model:search="filters.search"
      search-label="Email, téléphone, nom ou prénom"
      :filters="filterConfigs"
      :result-count="admin.usersPagination.total"
      :loading="admin.usersLoading"
      @reset="resetFilters"
    />

    <v-card class="soft-panel">
      <v-table v-if="admin.users.length">
        <thead>
          <tr>
            <th>ID</th>
            <th>Email</th>
            <th>Téléphone</th>
            <th>N° Demandes</th>
            <th>Statut</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          <tr
            v-for="user in admin.users"
            :key="user.id"
          >
            <td>{{ user.id }}</td>
            <td>{{ user.email }}</td>
            <td>{{ user.phone || '-' }}</td>
            <td>{{ user.requestsCount ?? user.requests?.length ?? 0 }}</td>

            <td>
              <v-chip
                :color="user.status ? 'success' : 'error'"
                size="small"
              >
                {{ user.status ? 'Actif' : 'Inactif' }}
              </v-chip>
            </td>
            <td>
              <v-tooltip text="Voir détails" location="top">
                <template #activator="{ props }">
                  <v-btn v-bind="props" size="small" icon="mdi-eye-outline" variant="text" @click="selectedUser = user" />
                </template>
              </v-tooltip>
            </td>
          </tr>
        </tbody>
      </v-table>

      <div v-else class="admin-empty-state">
        <v-icon icon="mdi-filter-search-outline" size="34" />
        <p>Aucun résultat ne correspond aux filtres sélectionnés.</p>
      </div>
    </v-card>

    <div v-if="admin.usersPagination.totalPages > 1" class="admin-pagination">
      <v-pagination
        v-model="filters.page"
        :length="admin.usersPagination.totalPages"
        rounded="circle"
        density="comfortable"
      />
    </div>

    <v-dialog v-model="detailsOpen" max-width="780" scrollable>
      <v-card rounded="lg">
        <v-card-title class="d-flex align-center">
          Détails utilisateur
          <v-spacer />
          <v-btn icon variant="text" @click="selectedUser = null"><v-icon icon="mdi-close" /></v-btn>
        </v-card-title>
        <v-card-text v-if="selectedUser">
          <v-list density="compact">
            <v-list-item title="Type de profil" :subtitle="profileTypeLabel(selectedProfile?.profileType)" />
            <template v-if="selectedProfile?.profileType === 'individual'">
              <v-list-item title="Civilité" :subtitle="selectedProfile.individualProfile?.civility || '-'" />
              <v-list-item title="Prénom" :subtitle="selectedProfile.individualProfile?.firstname || '-'" />
              <v-list-item title="Nom" :subtitle="selectedProfile.individualProfile?.lastname || '-'" />
            </template>
            <template v-else-if="selectedProfile?.profileType === 'company'">
              <v-list-item title="Raison sociale" :subtitle="selectedProfile.companyProfile?.companyName || '-'" />
              <v-list-item title="Forme juridique" :subtitle="selectedProfile.companyProfile?.legalForm || '-'" />
              <v-list-item title="SIREN" :subtitle="selectedProfile.companyProfile?.siren || '-'" />
              <v-list-item title="TVA" :subtitle="selectedProfile.companyProfile?.vatNumber || '-'" />
              <v-list-item title="Adresse" :subtitle="selectedProfile.companyProfile?.address || '-'" />
            </template>
            <v-list-item title="Email" :subtitle="selectedUser.email" />
            <v-list-item title="Téléphone" :subtitle="selectedUser.phone || '-'" />
            <v-list-item title="N° demandes" :subtitle="String(selectedUser.requestsCount ?? selectedUser.requests?.length ?? 0)" />
            <v-list-item title="Statut" :subtitle="selectedUser.status ? 'Actif' : 'Inactif'" />
            <v-list-item title="Date création" :subtitle="formatDate(selectedUser.createdAt)" />
          </v-list>

          <h3 class="text-subtitle-1 font-weight-bold mt-6 mb-3">Demandes liées</h3>
          <v-table density="compact">
            <tbody>
              <tr v-for="request in selectedUser.requests || []" :key="request.id">
                <td>{{ request.reference }}</td>
                <td>{{ request.service?.title }}</td>
                <td>{{ request.status }}</td>
              </tr>
              <tr v-if="!selectedUser.requests?.length"><td>Aucune demande liée.</td></tr>
            </tbody>
          </v-table>
        </v-card-text>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup lang="ts">
import AdminFiltersBar from '~/components/admin/AdminFiltersBar.vue';

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
});

const admin = useAdminStore();

const filters = reactive({
  search: '',
  role: 'client',
  status: 'all',
  profileType: 'all',
  page: 1,
  limit: 20,
});
const filterConfigs = [
  {
    key: 'status',
    label: 'Statut',
    items: [
      { title: 'Tous les statuts', value: 'all' },
      { title: 'Actif', value: 'active' },
      { title: 'Désactivé', value: 'inactive' },
    ],
  },
  {
    key: 'profileType',
    label: 'Type de profil',
    items: [
      { title: 'Tous les profils', value: 'all' },
      { title: 'Personne physique', value: 'individual' },
      { title: 'Société', value: 'company' },
    ],
  },
];
const filterValues = computed({
  get: () => ({
    status: filters.status,
    profileType: filters.profileType,
  }),
  set: (value) => {
    filters.status = String(value.status ?? 'all');
    filters.profileType = String(value.profileType ?? 'all');
  },
});

const fetchUsers = () => admin.fetchUsers(filters);
await fetchUsers();

watch(
  () => [filters.search, filters.role, filters.status, filters.profileType],
  () => {
    filters.page = 1;
    void fetchUsers();
  },
);

watch(
  () => filters.page,
  () => {
    void fetchUsers();
  },
);

const resetFilters = () => {
  Object.assign(filters, {
    search: '',
    role: 'client',
    status: 'all',
    profileType: 'all',
    page: 1,
    limit: 20,
  });
};

const selectedUser = ref<typeof admin.users[number] | null>(null);
const detailsOpen = computed({
  get: () => Boolean(selectedUser.value),
  set: (value) => {
    if (!value) selectedUser.value = null;
  },
});
const selectedProfile = computed(() => selectedUser.value?.profiles?.[0]);
const profileTypeLabel = (type?: string) =>
  ({
    individual: 'Personne physique',
    company: 'Société',
  })[type ?? ''] ?? '-';
const formatDate = (value?: string) => (value ? new Date(value).toLocaleString('fr-FR') : '-');
</script>

<style scoped>
.admin-empty-state {
  display: grid;
  gap: 10px;
  min-height: 220px;
  color: #38464a;
  place-items: center;
  text-align: center;
}

.admin-empty-state p {
  margin: 0;
  font-weight: 800;
}

.admin-pagination {
  display: flex;
  justify-content: center;
  margin-top: 18px;
}
</style>
