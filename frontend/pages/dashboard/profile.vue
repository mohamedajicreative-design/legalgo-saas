<template>
  <div>
    <div class="d-flex align-center mb-6">
      <div>
        <p class="text-caption text-medium-emphasis mb-1">Espace client</p>
        <h1 class="text-h4 font-weight-bold">Profil</h1>
      </div>
    </div>

    <v-alert v-if="success" type="success" variant="tonal" class="mb-4">
      {{ success }}
    </v-alert>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">
      {{ error }}
    </v-alert>

    <v-card class="soft-panel pa-5">
      <v-form @submit.prevent="submitProfile">
        <v-row>
          <v-col cols="12" md="6">
            <v-text-field v-model="form.email" label="Email" type="email" variant="outlined" />
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field v-model="form.phone" label="Téléphone" variant="outlined" />
          </v-col>
          <v-col cols="12">
            <v-btn-toggle v-model="profileType" mandatory color="primary" divided>
              <v-btn value="individual" prepend-icon="mdi-account-outline">Personne physique</v-btn>
              <v-btn value="company" prepend-icon="mdi-office-building-outline">Société</v-btn>
            </v-btn-toggle>
          </v-col>
        </v-row>

        <v-row v-if="profileType === 'individual'" class="mt-2">
          <v-col cols="12" md="4">
            <v-select
              v-model="individual.civility"
              :items="['Monsieur', 'Madame']"
              label="Civilité"
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" md="4">
            <v-text-field v-model="individual.firstname" label="Prénom" variant="outlined" />
          </v-col>
          <v-col cols="12" md="4">
            <v-text-field v-model="individual.lastname" label="Nom" variant="outlined" />
          </v-col>
        </v-row>

        <v-row v-else class="mt-2">
          <v-col cols="12" md="6">
            <v-text-field v-model="company.companyName" label="Raison sociale" variant="outlined" />
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field v-model="company.legalForm" label="Forme juridique" variant="outlined" />
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field v-model="company.siren" label="SIREN" variant="outlined" />
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field v-model="company.vatNumber" label="TVA intracommunautaire" variant="outlined" />
          </v-col>
          <v-col cols="12">
            <v-textarea v-model="company.address" label="Adresse" rows="2" variant="outlined" />
          </v-col>
        </v-row>

        <div class="d-flex justify-end mt-4">
          <v-btn color="primary" type="submit" :loading="loading">Mettre à jour</v-btn>
        </div>
      </v-form>
    </v-card>

    <ConfirmDialog
      :model-value="confirmDialog.open.value"
      :title="confirmDialog.options.title"
      :message="confirmDialog.options.message"
      :confirm-text="confirmDialog.options.confirmText"
      :cancel-text="confirmDialog.options.cancelText"
      @confirm="confirmDialog.answer(true)"
      @cancel="confirmDialog.answer(false)"
    />
  </div>
</template>

<script setup lang="ts">
import type { ApiResponse, ProfileType, User } from '~/types/api';

definePageMeta({ layout: 'dashboard', middleware: 'auth' });

const auth = useAuthStore();
const api = useApi();
const confirmDialog = useConfirmDialog();
const loading = ref(false);
const success = ref('');
const error = ref('');
const userResponse = await api<ApiResponse<User>>('/users/me');
const currentUser = ref(userResponse.data);
const profileType = ref<ProfileType>('individual');

const form = reactive({
  email: currentUser.value.email ?? '',
  phone: currentUser.value.phone ?? '',
});
const individual = reactive({
  civility: 'Monsieur',
  firstname: '',
  lastname: '',
});
const company = reactive({
  companyName: '',
  legalForm: '',
  siren: '',
  vatNumber: '',
  address: '',
});

const currentProfile =
  currentUser.value.profiles?.find((profile) => profile.profileType === 'company' && profile.companyProfile)
  ?? currentUser.value.profiles?.find((profile) => profile.profileType === 'individual' && profile.individualProfile)
  ?? currentUser.value.profiles?.[0];
if (currentProfile?.companyProfile) {
  profileType.value = 'company';
  company.companyName = currentProfile.companyProfile.companyName ?? '';
  company.legalForm = currentProfile.companyProfile.legalForm ?? '';
  company.siren = currentProfile.companyProfile.siren ?? '';
  company.vatNumber = currentProfile.companyProfile.vatNumber ?? '';
  company.address = currentProfile.companyProfile.address ?? '';
}
if (currentProfile?.individualProfile) {
  profileType.value = 'individual';
  individual.civility = currentProfile.individualProfile.civility || 'Monsieur';
  individual.firstname = currentProfile.individualProfile.firstname ?? '';
  individual.lastname = currentProfile.individualProfile.lastname ?? '';
}

const submitProfile = async () => {
  const ok = await confirmDialog.confirm({
    message: 'Confirmer la modification de vos informations personnelles ?',
  });
  if (!ok) return;

  loading.value = true;
  success.value = '';
  error.value = '';
  try {
    await api('/users/me', {
      method: 'PATCH',
      body: { email: form.email, phone: form.phone || undefined },
    });
    const updated = await api<ApiResponse<User>>('/users/me/profile', {
      method: 'PATCH',
      body:
        profileType.value === 'individual'
          ? {
              profileType: 'individual',
              civility: individual.civility || 'Monsieur',
              firstname: individual.firstname || undefined,
              lastname: individual.lastname || undefined,
            }
          : {
              profileType: 'company',
              companyName: company.companyName || undefined,
              legalForm: company.legalForm || undefined,
              siren: company.siren || undefined,
              vatNumber: company.vatNumber || undefined,
              address: company.address || undefined,
            },
    });
    currentUser.value = updated.data;
    auth.user = updated.data;
    auth.persist();
    success.value = 'Vos informations ont bien été modifiées.';
  } catch (err: any) {
    error.value = err?.data?.message === 'Email already exists'
      ? 'Cet email est déjà utilisé par un autre compte.'
      : err?.data?.message || 'Impossible de mettre à jour le profil.';
  } finally {
    loading.value = false;
  }
};
</script>
