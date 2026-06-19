<template>
  <div>
    <div class="d-flex align-end mb-6">
      <h1 class="text-h4 font-weight-bold">Services</h1>
      <v-spacer />
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openCreate">Nouveau service</v-btn>
    </div>

    <v-alert v-if="actionSuccess" type="success" variant="tonal" class="mb-4">
      {{ actionSuccess }}
    </v-alert>
    <v-alert v-if="actionError" type="error" variant="tonal" class="mb-4">
      {{ actionError }}
    </v-alert>

    <v-row>
      <v-col v-for="service in services.services" :key="service.id" cols="12" md="6">
        <v-card class="soft-panel pa-5">
          <div class="d-flex align-start">
            <div>
              <h2 class="text-h6">{{ service.title }}</h2>
              <p class="text-body-2 text-medium-emphasis">{{ service.slug }}</p>
            </div>
            <v-spacer />
            <v-chip :color="service.active ? 'success' : 'error'" size="small" variant="tonal">
              {{ service.active ? 'Actif' : 'Inactif' }}
            </v-chip>
          </div>
          <p class="text-body-2 mt-3">{{ service.description }}</p>
          <v-divider class="my-4" />
          <div class="d-flex align-center ga-2 flex-wrap">
            <v-chip size="small">{{ service.steps?.length || 0 }} étapes</v-chip>
            <v-chip size="small">{{ service.packs?.length || 0 }} packs</v-chip>
            <v-chip size="small">{{ service.requiredDocuments?.length || 0 }} documents requis</v-chip>
            <v-spacer />
            <v-btn size="small" variant="tonal" prepend-icon="mdi-file-document-multiple-outline" @click="openRequiredDocuments(service)">
              Documents
            </v-btn>
            <v-btn size="small" variant="tonal" prepend-icon="mdi-pencil-outline" @click.stop="openEdit(service)">
              Modifier
            </v-btn>
            <v-btn
              size="small"
              color="error"
              variant="tonal"
              prepend-icon="mdi-delete-outline"
              :loading="deletingId === service.id"
              :disabled="deletingId !== null && deletingId !== service.id"
              @click.stop="deleteService(service)"
            >
              Supprimer
            </v-btn>
          </div>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="dialog" max-width="980" scrollable>
      <v-card rounded="lg">
        <v-form @submit.prevent="saveService">
        <v-card-title>{{ editingId ? 'Modifier le service' : 'Nouveau service' }}</v-card-title>
        <v-card-text>
          <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
          <v-row>
            <v-col cols="12" md="6">
              <v-select v-model="form.categoryId" :items="categoryItems" label="Catégorie" variant="outlined" />
            </v-col>
            <v-col cols="12" md="6">
              <v-switch v-model="form.active" label="Service actif" color="primary" />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="form.title" label="Titre" variant="outlined" @update:model-value="syncSlug" />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="form.slug" label="Slug" variant="outlined" />
            </v-col>
            <v-col cols="12">
              <v-textarea v-model="form.description" label="Description" rows="3" variant="outlined" />
            </v-col>
          </v-row>

          <div class="d-flex align-center mt-4 mb-3">
            <h3 class="text-subtitle-1 font-weight-bold">Étapes du stepper</h3>
            <v-spacer />
            <v-btn size="small" prepend-icon="mdi-plus" variant="tonal" @click="addStep">Ajouter une étape</v-btn>
          </div>
          <v-expansion-panels>
            <v-expansion-panel v-for="(step, stepIndex) in form.steps" :key="step.localId">
              <v-expansion-panel-title>{{ step.title || `Étape ${stepIndex + 1}` }}</v-expansion-panel-title>
              <v-expansion-panel-text>
                <v-row>
                  <v-col cols="12" md="8">
                    <v-text-field v-model="step.title" label="Titre étape" variant="outlined" />
                  </v-col>
                  <v-col cols="12" md="4">
                    <v-text-field v-model.number="step.stepOrder" label="Ordre" type="number" variant="outlined" />
                  </v-col>
                </v-row>
                <div class="d-flex align-center mb-2">
                  <strong>Champs dynamiques</strong>
                  <v-spacer />
                  <v-btn size="small" variant="text" prepend-icon="mdi-plus" @click="addField(stepIndex)">Ajouter un champ</v-btn>
                </div>
                <v-table density="compact">
                  <tbody>
                    <tr v-for="(field, fieldIndex) in step.fields" :key="field.localId">
                      <td><v-text-field v-model="field.fieldName" label="Nom" density="compact" hide-details /></td>
                      <td><v-text-field v-model="field.fieldLabel" label="Libellé" density="compact" hide-details /></td>
                      <td>
                        <v-select v-model="field.fieldType" :items="fieldTypes" label="Type" density="compact" hide-details />
                      </td>
                      <td><v-checkbox v-model="field.required" label="Obligatoire" density="compact" hide-details /></td>
                      <td>
                        <v-btn icon variant="text" color="error" @click="step.fields.splice(fieldIndex, 1)">
                          <v-icon icon="mdi-delete-outline" />
                        </v-btn>
                      </td>
                    </tr>
                  </tbody>
                </v-table>
              </v-expansion-panel-text>
            </v-expansion-panel>
          </v-expansion-panels>

          <div class="d-flex align-center mt-6 mb-3">
            <h3 class="text-subtitle-1 font-weight-bold">Packs liés</h3>
            <v-spacer />
            <v-btn size="small" prepend-icon="mdi-plus" variant="tonal" @click="addPack">Ajouter un pack</v-btn>
          </div>
          <v-row>
            <v-col v-for="(pack, index) in form.packs" :key="pack.localId" cols="12" md="6">
              <v-card variant="outlined" class="pa-4">
                <v-text-field v-model="pack.title" label="Titre" variant="outlined" />
                <v-textarea v-model="pack.description" label="Description" rows="2" variant="outlined" />
                <v-row>
                  <v-col cols="6"><v-text-field v-model.number="pack.price" label="Prix" type="number" variant="outlined" /></v-col>
                  <v-col cols="6"><v-text-field v-model.number="pack.delayDays" label="Délai" type="number" variant="outlined" /></v-col>
                </v-row>
                <v-text-field v-model="pack.benefitsText" label="Avantages séparés par virgule" variant="outlined" />
                <v-switch v-model="pack.recommended" label="Badge recommandé" color="primary" />
                <v-switch v-model="pack.active" label="Pack actif" color="primary" />
                <v-btn color="error" variant="text" prepend-icon="mdi-delete-outline" @click="form.packs.splice(index, 1)">
                  Retirer
                </v-btn>
              </v-card>
            </v-col>
          </v-row>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" :disabled="saving" @click="dialog = false">Annuler</v-btn>
          <v-btn color="primary" type="submit" :loading="saving">Enregistrer</v-btn>
        </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <v-dialog v-model="documentsDialog" max-width="920" scrollable>
      <v-card rounded="lg">
        <v-card-title class="d-flex align-center">
          Documents requis · {{ documentsService?.title }}
          <v-spacer />
          <v-btn icon variant="text" @click="documentsDialog = false"><v-icon icon="mdi-close" /></v-btn>
        </v-card-title>
        <v-card-text>
          <v-alert v-if="documentsError" type="error" variant="tonal" class="mb-4">{{ documentsError }}</v-alert>

          <v-row class="mb-2">
            <v-col cols="12" md="4">
              <v-text-field v-model="requiredForm.title" label="Titre" variant="outlined" density="comfortable" />
            </v-col>
            <v-col cols="12" md="3">
              <v-text-field v-model="requiredForm.category" label="Catégorie" variant="outlined" density="comfortable" />
            </v-col>
            <v-col cols="12" md="5">
              <v-text-field v-model="requiredForm.description" label="Description" variant="outlined" density="comfortable" />
            </v-col>
            <v-col cols="12" md="3">
              <v-switch v-model="requiredForm.isRequired" label="Obligatoire" color="primary" hide-details />
            </v-col>
            <v-col cols="12" md="3">
              <v-switch v-model="requiredForm.active" label="Actif" color="primary" hide-details />
            </v-col>
            <v-col cols="12" md="6" class="d-flex justify-end align-center">
              <v-btn color="primary" prepend-icon="mdi-plus" :loading="documentsSaving" @click="saveRequiredDocument">
                {{ editingRequiredId ? 'Mettre à jour' : 'Ajouter' }}
              </v-btn>
              <v-btn v-if="editingRequiredId" class="ml-2" variant="text" @click="resetRequiredForm">Annuler</v-btn>
            </v-col>
          </v-row>

          <v-table v-if="requiredDocuments.length" density="comfortable">
            <thead>
              <tr>
                <th>Titre</th>
                <th>Catégorie</th>
                <th>Statut</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="document in requiredDocuments" :key="document.id">
                <td>
                  <strong>{{ document.title }}</strong>
                  <div class="text-caption text-medium-emphasis">{{ document.description }}</div>
                </td>
                <td>{{ document.category }}</td>
                <td>
                  <v-chip size="small" :color="document.isRequired ? 'error' : 'primary'" variant="tonal" class="mr-2">
                    {{ document.isRequired ? 'Obligatoire' : 'Optionnel' }}
                  </v-chip>
                  <v-chip size="small" :color="document.active ? 'success' : 'default'" variant="tonal">
                    {{ document.active ? 'Actif' : 'Inactif' }}
                  </v-chip>
                </td>
                <td>
                  <v-btn icon="mdi-pencil-outline" variant="text" @click="editRequiredDocument(document)" />
                  <v-btn icon="mdi-delete-outline" color="error" variant="text" @click="deleteRequiredDocument(document)" />
                </td>
              </tr>
            </tbody>
          </v-table>
          <v-alert v-else type="info" variant="tonal">Aucun document requis configuré pour ce service.</v-alert>
        </v-card-text>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteDialog" max-width="480">
      <v-card rounded="lg">
        <v-card-title class="text-h6 font-weight-bold">Supprimer le service ?</v-card-title>
        <v-card-text>
          <v-alert v-if="deleteError" type="error" variant="tonal" class="mb-4">
            {{ deleteError }}
          </v-alert>
          <p class="text-body-2 text-medium-emphasis mb-3">
            Confirmer la suppression de ce service ?
          </p>
          <p v-if="serviceToDelete" class="text-body-1 font-weight-bold mb-0">
            {{ serviceToDelete.title }}
          </p>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" :disabled="deletingId !== null" @click="closeDeleteDialog">Annuler</v-btn>
          <v-btn color="error" variant="flat" :loading="deletingId !== null" @click="confirmDeleteService">
            Supprimer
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
  </div>
</template>

<script setup lang="ts">
import { legalGoApi } from '~/services/api';
import type { LegalService, ServiceFieldType, ServiceRequiredDocument } from '~/types/api';

definePageMeta({ layout: 'admin', middleware: 'admin' });

const services = useServicesStore();
await Promise.all([services.fetchAll(true), services.fetchCategories()]);
const confirmDialog = useConfirmDialog();
const api = legalGoApi();

const dialog = ref(false);
const saving = ref(false);
const deletingId = ref<number | null>(null);
const deleteDialog = ref(false);
const serviceToDelete = ref<LegalService | null>(null);
const deleteError = ref('');
const actionSuccess = ref('');
const actionError = ref('');
const error = ref('');
const editingId = ref<number | null>(null);
const fieldTypes: ServiceFieldType[] = ['text', 'email', 'number', 'date', 'select', 'radio', 'checkbox', 'choice_card', 'company_search', 'textarea', 'file'];
const categoryItems = computed(() => services.categories.map((category) => ({ title: category.title, value: category.id })));

const form = reactive({
  categoryId: null as number | null,
  title: '',
  slug: '',
  description: '',
  active: true,
  steps: [] as any[],
  packs: [] as any[],
});
const documentsDialog = ref(false);
const documentsService = ref<LegalService | null>(null);
const requiredDocuments = ref<ServiceRequiredDocument[]>([]);
const documentsSaving = ref(false);
const documentsError = ref('');
const editingRequiredId = ref<number | null>(null);
const requiredForm = reactive({
  title: '',
  category: '',
  description: '',
  isRequired: true,
  active: true,
});

const localId = () => crypto?.randomUUID?.() ?? `local-${Date.now()}-${Math.random()}`;

const openCreate = () => {
  editingId.value = null;
  Object.assign(form, { categoryId: services.categories[0]?.id ?? null, title: '', slug: '', description: '', active: true, steps: [], packs: [] });
  addStep();
  addPack();
  error.value = '';
  actionError.value = '';
  actionSuccess.value = '';
  dialog.value = true;
};

const openEdit = (service: LegalService) => {
  try {
    editingId.value = service.id;
    Object.assign(form, {
      categoryId: service.category?.id ?? service.categoryId ?? services.categories[0]?.id ?? null,
      title: service.title,
      slug: service.slug,
      description: service.description ?? '',
      active: service.active,
      steps: (service.steps ?? []).map((step) => ({
        localId: localId(),
        title: step.title,
        stepOrder: step.stepOrder,
        fields: (step.fields ?? []).map((field) => ({ ...field, localId: localId() })),
      })),
      packs: (service.packs ?? []).map((pack) => ({
        ...pack,
        localId: localId(),
        price: Number(pack.price),
        benefitsText: pack.benefits?.join(', ') ?? '',
      })),
    });
    error.value = '';
    actionError.value = '';
    actionSuccess.value = '';
    dialog.value = true;
  } catch {
    actionError.value = 'Impossible d’ouvrir la modification de ce service.';
  }
};

const syncSlug = () => {
  if (editingId.value || form.slug) return;
  form.slug = form.title.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
};

const addStep = () => form.steps.push({ localId: localId(), title: '', stepOrder: form.steps.length + 1, fields: [] });
const addField = (stepIndex: number) => form.steps[stepIndex].fields.push({ localId: localId(), fieldName: '', fieldLabel: '', fieldType: 'text', required: false, sortOrder: form.steps[stepIndex].fields.length + 1 });
const addPack = () => form.packs.push({ localId: localId(), title: '', description: '', price: 0, delayDays: 1, benefitsText: '', recommended: false, active: true });

const payload = () => ({
  categoryId: Number(form.categoryId),
  title: form.title.trim(),
  slug: form.slug.trim(),
  description: form.description.trim(),
  active: form.active,
  steps: form.steps.map((step) => ({
    title: String(step.title ?? '').trim(),
    stepOrder: Number(step.stepOrder),
    fields: (step.fields ?? []).map((field: any, index: number) => ({
      fieldName: String(field.fieldName ?? '').trim(),
      fieldLabel: String(field.fieldLabel ?? '').trim(),
      fieldType: field.fieldType,
      required: Boolean(field.required),
      sortOrder: index + 1,
    })),
  })),
  packs: form.packs.map((pack) => ({
    title: String(pack.title ?? '').trim(),
    description: String(pack.description ?? '').trim(),
    price: Number(pack.price),
    delayDays: Number(pack.delayDays),
    benefits: String(pack.benefitsText || '').split(',').map((item) => item.trim()).filter(Boolean),
    recommended: Boolean(pack.recommended),
    active: Boolean(pack.active),
  })),
});

const saveService = async () => {
  error.value = '';
  actionError.value = '';
  actionSuccess.value = '';
  if (!form.categoryId || !form.title.trim() || !form.slug.trim()) {
    error.value = 'Catégorie, titre et slug sont obligatoires.';
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      const { packs, steps, ...base } = payload();
      await services.updateService(editingId.value, base);
      actionSuccess.value = 'Service modifié avec succès.';
    } else {
      await services.createService(payload() as any);
      actionSuccess.value = 'Service créé avec succès.';
    }
    dialog.value = false;
  } catch (err: any) {
    error.value = Array.isArray(err?.data?.message)
      ? err.data.message.join(', ')
      : err?.data?.message || 'Impossible d’enregistrer le service.';
  } finally {
    saving.value = false;
  }
};

const deleteService = (service: LegalService) => {
  actionError.value = '';
  actionSuccess.value = '';
  deleteError.value = '';
  serviceToDelete.value = service;
  deleteDialog.value = true;
};

const closeDeleteDialog = () => {
  if (deletingId.value !== null) return;
  deleteDialog.value = false;
  serviceToDelete.value = null;
  deleteError.value = '';
};

const resetDeleteDialog = () => {
  deleteDialog.value = false;
  serviceToDelete.value = null;
  deleteError.value = '';
};

const confirmDeleteService = async () => {
  if (!serviceToDelete.value || deletingId.value !== null) return;

  deletingId.value = serviceToDelete.value.id;
  actionError.value = '';
  actionSuccess.value = '';
  deleteError.value = '';
  try {
    const result = await services.deleteService(serviceToDelete.value.id);
    actionSuccess.value = result?.message || 'Service supprimé avec succès.';
    resetDeleteDialog();
  } catch (err: any) {
    deleteError.value = Array.isArray(err?.data?.message)
      ? err.data.message.join(', ')
      : err?.data?.message || 'Impossible de supprimer ce service.';
    actionError.value = deleteError.value;
  } finally {
    deletingId.value = null;
  }
};

const resetRequiredForm = () => {
  editingRequiredId.value = null;
  Object.assign(requiredForm, {
    title: '',
    category: '',
    description: '',
    isRequired: true,
    active: true,
  });
};

const openRequiredDocuments = async (service: LegalService) => {
  documentsService.value = service;
  documentsDialog.value = true;
  documentsError.value = '';
  resetRequiredForm();
  requiredDocuments.value = await api.getAdminServiceRequiredDocuments(service.id);
};

const saveRequiredDocument = async () => {
  if (!documentsService.value || !requiredForm.title || !requiredForm.category) {
    documentsError.value = 'Titre et catégorie sont obligatoires.';
    return;
  }

  documentsSaving.value = true;
  documentsError.value = '';
  try {
    const payload = {
      title: requiredForm.title,
      category: requiredForm.category,
      description: requiredForm.description,
      isRequired: requiredForm.isRequired,
      active: requiredForm.active,
    };
    if (editingRequiredId.value) {
      await api.updateRequiredDocument(editingRequiredId.value, payload);
    } else {
      await api.createRequiredDocument(documentsService.value.id, payload);
    }
    requiredDocuments.value = await api.getAdminServiceRequiredDocuments(documentsService.value.id);
    await services.fetchAll(true);
    resetRequiredForm();
  } catch (err: any) {
    documentsError.value = err?.data?.message || 'Impossible d’enregistrer le document requis.';
  } finally {
    documentsSaving.value = false;
  }
};

const editRequiredDocument = (document: ServiceRequiredDocument) => {
  editingRequiredId.value = document.id;
  Object.assign(requiredForm, {
    title: document.title,
    category: document.category,
    description: document.description ?? '',
    isRequired: document.isRequired,
    active: document.active,
  });
};

const deleteRequiredDocument = async (document: ServiceRequiredDocument) => {
  const ok = await confirmDialog.confirm({
    title: 'Supprimer le document requis ?',
    message: `Confirmer la suppression de "${document.title}" ?`,
    confirmText: 'Supprimer',
  });
  if (!ok || !documentsService.value) return;
  await api.deleteRequiredDocument(document.id);
  requiredDocuments.value = await api.getAdminServiceRequiredDocuments(documentsService.value.id);
  await services.fetchAll(true);
};
</script>
