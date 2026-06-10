<template>
  <div>
    <div class="d-flex align-end mb-6">
      <div>
        <h1 class="text-h4 font-weight-bold">Packs</h1>
        <p class="text-body-2 text-medium-emphasis mt-1">Organisation par catégorie et par service.</p>
      </div>
      <v-spacer />
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openCreate">Nouveau pack</v-btn>
    </div>

    <v-card class="soft-panel pa-4 mb-5">
      <v-row dense>
        <v-col cols="12" md="4">
          <v-select
            v-model="filters.categoryId"
            :items="categoryFilterItems"
            label="Catégorie"
            variant="outlined"
            density="comfortable"
            hide-details
          />
        </v-col>
        <v-col cols="12" md="4">
          <v-select
            v-model="filters.serviceId"
            :items="serviceFilterItems"
            label="Service"
            variant="outlined"
            density="comfortable"
            hide-details
          />
        </v-col>
        <v-col cols="12" md="4">
          <v-select
            v-model="filters.status"
            :items="statusFilterItems"
            label="Statut"
            variant="outlined"
            density="comfortable"
            hide-details
          />
        </v-col>
      </v-row>
    </v-card>

    <div class="pack-groups">
      <v-card v-for="category in groupedCategories" :key="category.id" class="soft-panel pa-5">
        <div class="category-heading">
          <div>
            <p>Catégorie</p>
            <h2>{{ category.title }}</h2>
          </div>
          <v-chip color="primary" variant="tonal">{{ category.packCount }} pack{{ category.packCount > 1 ? 's' : '' }}</v-chip>
        </div>

        <div class="service-groups">
          <section v-for="service in category.services" :key="service.id" class="service-group">
            <div class="service-heading">
              <div>
                <p>Service</p>
                <h3>{{ service.title }}</h3>
              </div>
              <v-btn size="small" variant="tonal" prepend-icon="mdi-plus" @click="openCreate(service.id)">
                Ajouter
              </v-btn>
            </div>

            <div class="pack-grid">
              <v-card v-for="pack in service.packs" :key="pack.id" class="pack-card" elevation="0">
                <div class="d-flex align-start">
                  <div>
                    <p class="text-caption text-medium-emphasis">Pack</p>
                    <h4 class="text-h6">{{ pack.title }}</h4>
                  </div>
                  <v-spacer />
                  <v-chip v-if="pack.recommended" color="primary" size="small" variant="tonal">Recommandé</v-chip>
                </div>
                <p class="text-body-2 text-medium-emphasis">{{ pack.description }}</p>
                <div class="pack-meta">
                  <strong>{{ pack.price }} €</strong>
                  <span>{{ pack.delayDays }} jour(s)</span>
                  <v-chip :color="pack.active === false ? 'error' : 'success'" size="small" variant="tonal">
                    {{ pack.active === false ? 'Inactif' : 'Actif' }}
                  </v-chip>
                </div>
                <v-divider class="my-4" />
                <div class="d-flex flex-wrap ga-2">
                  <v-btn size="small" variant="tonal" prepend-icon="mdi-pencil-outline" @click="openEdit(service.id, pack)">
                    Modifier
                  </v-btn>
                  <v-btn size="small" color="error" variant="tonal" prepend-icon="mdi-delete-outline" @click="deletePack(pack.id)">
                    Supprimer
                  </v-btn>
                </div>
              </v-card>
            </div>
          </section>
        </div>
      </v-card>

      <v-alert v-if="!groupedCategories.length" type="info" variant="tonal">
        Aucun pack ne correspond aux filtres sélectionnés.
      </v-alert>
    </div>

    <v-dialog v-model="dialog" max-width="620">
      <v-card rounded="lg">
        <v-card-title>{{ editingId ? 'Modifier le pack' : 'Nouveau pack' }}</v-card-title>
        <v-card-text>
          <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
          <v-select v-model="form.serviceId" :items="serviceItems" label="Service" variant="outlined" />
          <v-text-field v-model="form.title" label="Titre" variant="outlined" />
          <v-textarea v-model="form.description" label="Description" rows="3" variant="outlined" />
          <v-row>
            <v-col cols="12" md="6">
              <v-text-field v-model.number="form.price" label="Prix" type="number" variant="outlined" />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model.number="form.delayDays" label="Délai en jours" type="number" variant="outlined" />
            </v-col>
          </v-row>
          <v-text-field v-model="form.benefitsText" label="Avantages séparés par virgule" variant="outlined" />
          <v-switch v-model="form.recommended" label="Badge recommandé" color="primary" />
          <v-switch v-model="form.active" label="Actif" color="primary" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dialog = false">Annuler</v-btn>
          <v-btn color="primary" :loading="saving" @click="savePack">Enregistrer</v-btn>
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
  </div>
</template>

<script setup lang="ts">
import type { LegalService, Pack } from '~/types/api';

definePageMeta({ layout: 'admin', middleware: 'admin' });

const services = useServicesStore();
await Promise.all([services.fetchAll(true), services.fetchCategories()]);
const confirmDialog = useConfirmDialog();

const dialog = ref(false);
const saving = ref(false);
const error = ref('');
const editingId = ref<number | null>(null);
const filters = reactive({
  categoryId: 'all',
  serviceId: 'all',
  status: 'all',
});
const categoryFilterItems = computed(() => [
  { title: 'Toutes les catégories', value: 'all' },
  ...services.categories.map((category) => ({ title: category.title, value: String(category.id) })),
]);
const serviceFilterItems = computed(() => [
  { title: 'Tous les services', value: 'all' },
  ...filteredServicesByCategory.value.map((service) => ({ title: service.title, value: String(service.id) })),
]);
const statusFilterItems = [
  { title: 'Tous les statuts', value: 'all' },
  { title: 'Actifs', value: 'active' },
  { title: 'Inactifs', value: 'inactive' },
];
const serviceItems = computed(() => services.services.map((service) => ({ title: service.title, value: service.id })));
const form = reactive({
  serviceId: null as number | null,
  title: '',
  description: '',
  price: 0,
  delayDays: 1,
  benefitsText: '',
  recommended: false,
  active: true,
});

const filteredServicesByCategory = computed(() =>
  filters.categoryId === 'all'
    ? services.services
    : services.services.filter((service) => String(service.category?.id ?? service.categoryId) === filters.categoryId),
);

const groupedCategories = computed(() => {
  const categories = new Map<string, { id: string; title: string; services: Array<LegalService & { packs: Pack[] }>; packCount: number }>();

  filteredServicesByCategory.value.forEach((service) => {
    if (filters.serviceId !== 'all' && String(service.id) !== filters.serviceId) return;

    const packs = (service.packs ?? []).filter((pack) => {
      if (filters.status === 'active') return pack.active !== false;
      if (filters.status === 'inactive') return pack.active === false;
      return true;
    });
    if (!packs.length) return;

    const categoryId = String(service.category?.id ?? service.categoryId ?? 'uncategorized');
    const categoryTitle = service.category?.title ?? 'Sans catégorie';
    if (!categories.has(categoryId)) {
      categories.set(categoryId, { id: categoryId, title: categoryTitle, services: [], packCount: 0 });
    }

    const category = categories.get(categoryId)!;
    category.services.push({ ...service, packs });
    category.packCount += packs.length;
  });

  return Array.from(categories.values());
});

watch(
  () => filters.categoryId,
  () => {
    filters.serviceId = 'all';
  },
);

const openCreate = (serviceId?: number) => {
  editingId.value = null;
  Object.assign(form, {
    serviceId: serviceId ?? services.services[0]?.id ?? null,
    title: '',
    description: '',
    price: 0,
    delayDays: 1,
    benefitsText: '',
    recommended: false,
    active: true,
  });
  error.value = '';
  dialog.value = true;
};

const openEdit = (serviceId: number, pack: Pack) => {
  editingId.value = pack.id;
  Object.assign(form, {
    serviceId,
    title: pack.title,
    description: pack.description ?? '',
    price: Number(pack.price),
    delayDays: pack.delayDays,
    benefitsText: pack.benefits?.join(', ') ?? '',
    recommended: Boolean(pack.recommended),
    active: pack.active !== false,
  });
  error.value = '';
  dialog.value = true;
};

const packPayload = () => ({
  serviceId: Number(form.serviceId),
  title: form.title,
  description: form.description,
  price: Number(form.price),
  delayDays: Number(form.delayDays),
  benefits: form.benefitsText.split(',').map((item) => item.trim()).filter(Boolean),
  recommended: form.recommended,
  active: form.active,
});

const savePack = async () => {
  const ok = await confirmDialog.confirm({
    message: editingId.value ? 'Confirmer la modification de ce pack ?' : 'Confirmer la création de ce pack ?',
  });
  if (!ok) return;
  error.value = '';
  saving.value = true;
  try {
    if (editingId.value) {
      await services.updatePack(editingId.value, packPayload());
    } else {
      await services.createPack(packPayload() as any);
    }
    dialog.value = false;
  } catch (err: any) {
    error.value = err?.data?.message || 'Impossible d’enregistrer le pack.';
  } finally {
    saving.value = false;
  }
};

const deletePack = async (id: number) => {
  const ok = await confirmDialog.confirm({
    title: 'Supprimer le pack ?',
    message: 'Confirmer la suppression de ce pack ?',
    confirmText: 'Supprimer',
  });
  if (!ok) return;
  await services.deletePack(id);
};
</script>

<style scoped>
.pack-groups,
.service-groups {
  display: grid;
  gap: 18px;
}

.category-heading,
.service-heading {
  display: flex;
  gap: 16px;
  align-items: center;
  margin-bottom: 18px;
}

.category-heading p,
.service-heading p {
  margin: 0 0 4px;
  color: #667085;
  font-size: 12px;
  font-weight: 900;
  text-transform: uppercase;
}

.category-heading h2,
.service-heading h3 {
  margin: 0;
  color: #38464a;
}

.service-group {
  padding: 16px;
  background: #fbfcff;
  border: 1px solid #e0e4eb;
  border-radius: 8px;
}

.pack-grid {
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.pack-card {
  display: grid;
  gap: 12px;
  padding: 18px;
  border: 1px solid #e0e4eb;
  border-radius: 8px;
}

.pack-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.pack-meta strong {
  color: #4552c6;
  font-size: 22px;
}

@media (max-width: 1100px) {
  .pack-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .category-heading,
  .service-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .pack-grid {
    grid-template-columns: 1fr;
  }
}
</style>
