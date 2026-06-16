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
      <v-form @submit.prevent="saveProfile">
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
          <v-btn color="primary" type="button" :loading="loading" @click="saveProfile">Mettre à jour</v-btn>
        </div>
      </v-form>
    </v-card>

    <v-snackbar v-model="toast.open" :color="toast.color" timeout="3500">
      {{ toast.message }}
    </v-snackbar>
  </div>
</template>

<script setup lang="ts">
import type { ApiResponse, ProfileType, User } from '~/types/api';

definePageMeta({ layout: 'dashboard', middleware: 'auth' });

const auth = useAuthStore();
const api = useApi();
const loading = ref(false);
const success = ref('');
const error = ref('');
const toast = reactive({
  open: false,
  message: '',
  color: 'success',
});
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

const applyUserToForm = (user: User) => {
  form.email = user.email ?? '';
  form.phone = user.phone ?? '';

  const currentProfile =
    user.profiles?.find((profile) => profile.profileType === 'company' && profile.companyProfile)
    ?? user.profiles?.find((profile) => profile.profileType === 'individual' && profile.individualProfile)
    ?? user.profiles?.[0];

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
};

applyUserToForm(currentUser.value);

const showToast = (message: string, color = 'success') => {
  toast.message = message;
  toast.color = color;
  toast.open = true;
};

const saveProfile = async () => {
  if (loading.value) return;

  loading.value = true;
  success.value = '';
  error.value = '';
  try {
    await api('/users/me', {
      method: 'PATCH',
      body: {
        email: form.email.trim(),
        phone: form.phone.trim() || null,
      },
    });
    const updated = await api<ApiResponse<User>>('/users/me/profile', {
      method: 'PATCH',
      body:
        profileType.value === 'individual'
          ? {
              profileType: 'individual',
              civility: individual.civility || 'Monsieur',
              firstname: individual.firstname.trim(),
              lastname: individual.lastname.trim(),
            }
          : {
              profileType: 'company',
              companyName: company.companyName.trim(),
              legalForm: company.legalForm.trim(),
              siren: company.siren.trim(),
              vatNumber: company.vatNumber.trim(),
              address: company.address.trim(),
            },
    });
    currentUser.value = updated.data;
    applyUserToForm(updated.data);
    auth.user = updated.data;
    auth.persist();
    success.value = 'Vos informations ont bien été modifiées.';
    showToast(success.value, 'success');
  } catch (err: any) {
    const message = Array.isArray(err?.data?.message)
      ? err.data.message.join(', ')
      : err?.data?.message;
    error.value = message === 'Email already exists'
      ? 'Cet email est déjà utilisé par un autre compte.'
      : message || 'Impossible de mettre à jour le profil.';
    showToast(error.value, 'error');
  } finally {
    loading.value = false;
  }
};
</script>
