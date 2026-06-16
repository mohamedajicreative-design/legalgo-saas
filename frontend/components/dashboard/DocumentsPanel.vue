<template>
  <section class="documents-panel">
    <div class="d-flex align-center mb-3">
      <h3 class="text-subtitle-1 font-weight-bold mb-0">Documents</h3>
      <v-spacer />
      <v-btn size="small" variant="tonal" prepend-icon="mdi-refresh" :loading="loading" @click="reload">
        Actualiser
      </v-btn>
    </div>

    <v-alert v-if="success" type="success" variant="tonal" class="mb-3">{{ success }}</v-alert>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-3">{{ error }}</v-alert>
    <v-alert v-if="isFinalRequest" type="info" variant="tonal" class="mb-3">
      Ce dossier est clôturé. Les documents ne peuvent plus être modifiés.
    </v-alert>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-3" rounded />

    <div v-if="!loading && requiredDocuments.length" class="required-documents">
      <article v-for="item in requiredDocumentRows" :key="item.required.id" class="document-card">
        <div class="document-card__icon">
          <v-icon icon="mdi-file-document-outline" size="24" />
        </div>
        <div class="document-card__body">
          <div class="document-card__heading">
            <strong>{{ item.required.title }}</strong>
            <div class="d-flex align-center ga-2 flex-wrap">
              <v-chip size="x-small" :color="item.required.isRequired ? 'error' : 'primary'" variant="tonal">
                {{ item.required.isRequired ? 'Obligatoire' : 'Optionnel' }}
              </v-chip>
              <v-chip size="x-small" :color="statusColor(item.status)" variant="tonal">
                {{ statusLabel(item.status) }}
              </v-chip>
            </div>
          </div>
          <p>{{ item.required.description || item.required.category }}</p>
          <p v-if="item.document?.rejectionReason" class="document-card__reason">
            Motif : {{ item.document.rejectionReason }}
          </p>

          <div class="document-card__actions">
            <v-file-input
              v-if="canUpload"
              v-model="requiredUploadFiles[item.required.id]"
              :label="item.document?.originalName || 'Ajouter un fichier'"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              density="compact"
              variant="outlined"
              prepend-icon=""
              prepend-inner-icon="mdi-paperclip"
              hide-details
            />
            <v-btn
              v-if="canUpload"
              color="primary"
              variant="tonal"
              prepend-icon="mdi-upload"
              :loading="uploadingRequiredId === String(item.required.id)"
              @click="uploadRequired(item.required)"
            >
              Uploader
            </v-btn>
            <v-btn
              v-if="item.document?.file"
              variant="tonal"
              prepend-icon="mdi-download"
              @click="download(item.document)"
            >
              Télécharger
            </v-btn>
            <template v-if="admin && item.document">
              <v-btn
                icon="mdi-check"
                variant="text"
                title="Valider"
                :disabled="!canModerateDocument(item.document)"
                @click="validateDocument(item.document)"
              />
              <v-btn
                icon="mdi-close"
                variant="text"
                title="Rejeter"
                :disabled="!canModerateDocument(item.document)"
                @click="openReject(item.document)"
              />
            </template>
          </div>
        </div>
      </article>
    </div>

    <v-list v-if="!loading && unmatchedDocuments.length" class="documents-list mt-4" density="compact">
      <v-list-item v-for="document in unmatchedDocuments" :key="document.id" prepend-icon="mdi-file-document-outline">
        <template #title>
          <div class="d-flex align-center ga-2 flex-wrap">
            <span>{{ document.title }}</span>
            <v-chip size="x-small" :color="statusColor(document.status)" variant="tonal">
              {{ statusLabel(document.status) }}
            </v-chip>
          </div>
        </template>
        <template #subtitle>
          <div>
            <span>{{ document.type }}</span>
            <span v-if="document.originalName"> · {{ document.originalName }}</span>
            <span v-if="document.requestedMessage"> · {{ document.requestedMessage }}</span>
            <span v-if="document.rejectionReason"> · Motif : {{ document.rejectionReason }}</span>
          </div>
        </template>
        <template #append>
          <div class="d-flex ga-2 flex-wrap justify-end">
            <template v-if="canUpload && document.status !== 'validated'">
              <v-file-input
                v-model="requestedUploadFiles[document.id]"
                :label="document.status === 'rejected' ? 'Renvoyer' : 'Uploader'"
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                density="compact"
                variant="outlined"
                prepend-icon=""
                prepend-inner-icon="mdi-paperclip"
                hide-details
                class="requested-upload-input"
              />
              <v-btn
                size="small"
                color="primary"
                variant="tonal"
                prepend-icon="mdi-upload"
                :loading="uploadingRequestedId === String(document.id)"
                @click="uploadRequested(document)"
              >
                {{ document.status === 'rejected' ? 'Renvoyer' : 'Uploader' }}
              </v-btn>
            </template>
            <v-btn
              v-if="document.file"
              size="small"
              icon="mdi-download"
              variant="text"
              title="Télécharger"
              @click="download(document)"
            />
            <template v-if="admin">
              <v-btn
                size="small"
                icon="mdi-check"
                variant="text"
                title="Valider"
                :disabled="!canModerateDocument(document)"
                @click="validateDocument(document)"
              />
              <v-btn
                size="small"
                icon="mdi-close"
                variant="text"
                title="Rejeter"
                :disabled="!canModerateDocument(document)"
                @click="openReject(document)"
              />
              <v-btn size="small" icon="mdi-delete-outline" variant="text" title="Supprimer" @click="remove(document)" />
            </template>
          </div>
        </template>
      </v-list-item>
    </v-list>
    <v-alert v-if="!loading && !requiredDocuments.length && !unmatchedDocuments.length" type="info" variant="tonal" class="mb-4">
      Aucun document n’est requis pour ce dossier.
    </v-alert>

    <template v-if="admin">
      <v-divider class="my-4" />
      <v-row>
        <v-col cols="12" md="4">
          <v-text-field v-model="requestForm.title" label="Document à demander" density="comfortable" variant="outlined" />
        </v-col>
        <v-col cols="12" md="3">
          <v-text-field v-model="requestForm.type" label="Type" density="comfortable" variant="outlined" />
        </v-col>
        <v-col cols="12" md="5">
          <v-text-field v-model="requestForm.message" label="Message client" density="comfortable" variant="outlined" />
        </v-col>
        <v-col cols="12" class="d-flex justify-end">
          <v-btn color="secondary" variant="tonal" prepend-icon="mdi-file-question-outline" @click="requestMissing">
            Demander un document
          </v-btn>
        </v-col>
      </v-row>
    </template>

    <v-dialog v-model="rejectDialog" max-width="520">
      <v-card rounded="lg">
        <v-card-title>Rejeter le document</v-card-title>
        <v-card-text>
          <v-textarea v-model="rejectReason" label="Motif du rejet" variant="outlined" rows="3" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="rejectDialog = false">Annuler</v-btn>
          <v-btn color="primary" @click="confirmReject">Confirmer</v-btn>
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
  </section>
</template>

<script setup lang="ts">
import { legalGoApi } from '~/services/api';
import type { DocumentStatus, LegalDocument, ServiceRequiredDocument } from '~/types/api';

const props = defineProps<{
  requestId: number | string;
  serviceId?: number | string;
  requestStatus?: string;
  documents?: LegalDocument[];
  requiredDocuments?: ServiceRequiredDocument[];
  admin?: boolean;
}>();

const emit = defineEmits<{
  updated: [documents: LegalDocument[]];
}>();

function normalizeRequiredDocuments(documents?: ServiceRequiredDocument[]) {
  return (documents ?? []).filter((document) => document.active !== false);
}

function sameId(left?: number | string | null, right?: number | string | null) {
  return left !== undefined && left !== null && right !== undefined && right !== null && String(left) === String(right);
}

function statusLabel(status: DocumentStatus | 'missing') {
  return ({
    missing: 'Non envoyé',
    pending: 'En attente',
    sent: 'Envoyé',
    validated: 'Validé',
    rejected: 'Rejeté',
    official_available: 'Disponible',
  })[status] ?? status;
}

function statusColor(status: DocumentStatus | 'missing') {
  return ({
    missing: 'grey',
    pending: 'warning',
    sent: 'primary',
    validated: 'success',
    rejected: 'error',
    official_available: 'secondary',
  })[status] ?? 'primary';
}

const api = legalGoApi();
const confirmDialog = useConfirmDialog();
const loading = ref(false);
const success = ref('');
const error = ref('');
const localDocuments = ref<LegalDocument[]>(props.documents ?? []);
const requiredDocuments = ref<ServiceRequiredDocument[]>(normalizeRequiredDocuments(props.requiredDocuments));
const requiredUploadFiles = reactive<Record<string, File | File[] | null>>({});
const requestedUploadFiles = reactive<Record<string, File | File[] | null>>({});
const uploadingRequiredId = ref<string | null>(null);
const uploadingRequestedId = ref<string | null>(null);
const rejectDialog = ref(false);
const rejectReason = ref('');
const rejectTarget = ref<LegalDocument | null>(null);

const requestForm = reactive({
  title: '',
  type: '',
  message: '',
});

const finalRequestStatuses = new Set(['completed', 'rejected', 'cancelled']);
const isFinalRequest = computed(() => Boolean(props.requestStatus && finalRequestStatuses.has(props.requestStatus)));
const canUpload = computed(() => !props.admin && !isFinalRequest.value);

async function loadRequiredDocuments() {
  const initialRequiredDocuments = normalizeRequiredDocuments(props.requiredDocuments);
  if (initialRequiredDocuments.length) {
    requiredDocuments.value = initialRequiredDocuments;
    return;
  }

  const serviceId = Number(props.serviceId);
  if (!Number.isFinite(serviceId) || serviceId < 1) {
    requiredDocuments.value = [];
    return;
  }

  loading.value = true;
  error.value = '';
  try {
    const documents = props.admin
      ? await api.getAdminServiceRequiredDocuments(serviceId)
      : await api.getServiceRequiredDocuments(serviceId);
    requiredDocuments.value = normalizeRequiredDocuments(documents);
  } catch {
    requiredDocuments.value = [];
    error.value = 'Impossible de charger les documents requis pour ce dossier.';
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.documents,
  (documents) => {
    localDocuments.value = documents ?? [];
  },
);

watch(
  () => props.requiredDocuments,
  (documents) => {
    const normalized = normalizeRequiredDocuments(documents);
    if (normalized.length) {
      requiredDocuments.value = normalized;
    }
  },
);

watch(
  () => [props.serviceId, props.requiredDocuments],
  () => {
    void loadRequiredDocuments();
  },
  { immediate: true },
);

const requiredDocumentRows = computed(() =>
  requiredDocuments.value.map((required) => {
    const matches = localDocuments.value
      .filter((document) => sameId(document.serviceRequiredDocumentId, required.id))
      .sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime());
    const document = matches[0] ?? null;
    return {
      required,
      document,
      status: document?.status ?? 'missing',
    };
  }),
);

const unmatchedDocuments = computed(() =>
  localDocuments.value.filter((document) => !document.serviceRequiredDocumentId),
);

const canModerateDocument = (document?: LegalDocument | null) => document?.status === 'sent';

const replaceLocalDocument = (updatedDocument: LegalDocument) => {
  const nextDocuments = [...localDocuments.value];
  const index = nextDocuments.findIndex((document) => sameId(document.id, updatedDocument.id));
  if (index >= 0) {
    nextDocuments[index] = updatedDocument;
  } else {
    nextDocuments.unshift(updatedDocument);
  }
  localDocuments.value = nextDocuments;
  emit('updated', nextDocuments);
};

const reload = async () => {
  loading.value = true;
  error.value = '';
  try {
    const payload = await api.getRequestDocuments(props.requestId);
    localDocuments.value = payload.documents;
    if (payload.requiredDocuments.length) {
      requiredDocuments.value = normalizeRequiredDocuments(payload.requiredDocuments);
    }
    emit('updated', payload.documents);
  } catch (err: any) {
    console.error('[DocumentsPanel] reload error', err);
    error.value = err?.data?.message || 'Impossible d’actualiser les documents.';
  } finally {
    loading.value = false;
  }
};

const uploadRequired = async (requiredDocument: ServiceRequiredDocument) => {
  if (!canUpload.value) {
    error.value = 'Ce dossier est clôturé. Les documents ne peuvent plus être modifiés.';
    return;
  }
  const requiredDocumentKey = String(requiredDocument.id);
  const value = requiredUploadFiles[requiredDocumentKey];
  const file = Array.isArray(value) ? value[0] : value;
  if (!file) {
    error.value = 'Veuillez sélectionner un fichier.';
    return;
  }

  uploadingRequiredId.value = requiredDocumentKey;
  error.value = '';
  success.value = '';
  try {
    const formData = new FormData();
    formData.append('requestId', String(props.requestId));
    formData.append('requiredDocumentId', String(requiredDocument.id));
    formData.append('title', requiredDocument.title);
    formData.append('type', requiredDocument.category);
    formData.append('file', file);
    await api.uploadDocument(formData);
    requiredUploadFiles[requiredDocumentKey] = null;
    success.value = 'Document envoyé avec succès.';
    await reload();
  } catch (err: any) {
    error.value = err?.data?.message || 'Impossible d’envoyer le document.';
  } finally {
    uploadingRequiredId.value = null;
  }
};

const uploadRequested = async (document: LegalDocument) => {
  if (!canUpload.value) {
    error.value = 'Ce dossier est clôturé. Les documents ne peuvent plus être modifiés.';
    return;
  }
  const documentKey = String(document.id);
  const value = requestedUploadFiles[documentKey];
  const file = Array.isArray(value) ? value[0] : value;
  if (!file) {
    error.value = 'Veuillez sélectionner un fichier.';
    return;
  }

  uploadingRequestedId.value = documentKey;
  error.value = '';
  success.value = '';
  try {
    const formData = new FormData();
    formData.append('requestId', String(props.requestId));
    formData.append('title', document.title);
    formData.append('type', document.type);
    formData.append('file', file);
    await api.uploadDocument(formData);
    requestedUploadFiles[documentKey] = null;
    success.value = document.status === 'rejected' ? 'Document renvoyé avec succès.' : 'Document envoyé avec succès.';
    await reload();
  } catch (err: any) {
    console.error('[DocumentsPanel] requested upload error', err);
    error.value = err?.data?.message || 'Impossible d’envoyer le document.';
  } finally {
    uploadingRequestedId.value = null;
  }
};

const download = async (document: LegalDocument) => {
  await api.downloadDocument(document);
};

const validateDocument = async (document: LegalDocument) => {
  console.log('[DocumentsPanel] validate document click', document);
  await setStatus(document, 'validated');
};

const setStatus = async (document: LegalDocument, status: DocumentStatus, rejectionReason?: string) => {
  console.log('[DocumentsPanel] status click', { document, status, rejectionReason });
  if (status === 'rejected' && !rejectionReason?.trim()) {
    error.value = 'Le motif du rejet est obligatoire.';
    return false;
  }
  error.value = '';
  success.value = '';
  const payload = {
    status,
    ...(status === 'rejected' ? { rejectionReason: rejectionReason?.trim() } : {}),
  };
  console.log('[DocumentsPanel] PATCH /api/v1/admin/documents/:id/status payload', {
    documentId: document.id,
    payload,
  });
  try {
    const response = await api.updateDocumentStatus(document.id, payload);
    console.log('[DocumentsPanel] status response', response);
    replaceLocalDocument(response);
    success.value =
      status === 'validated'
        ? 'Document validé. Le client a été notifié.'
        : 'Document rejeté. Le client a été notifié.';
    return true;
  } catch (err: any) {
    console.error('[DocumentsPanel] status error', err);
    error.value = err?.data?.message || 'Impossible de mettre à jour le statut du document.';
    return false;
  }
};

const openReject = (document: LegalDocument) => {
  rejectTarget.value = document;
  rejectReason.value = '';
  rejectDialog.value = true;
};

const confirmReject = async () => {
  if (!rejectTarget.value) return;
  const reason = rejectReason.value.trim();
  if (!reason) {
    error.value = 'Le motif du rejet est obligatoire.';
    return;
  }
  const updated = await setStatus(rejectTarget.value, 'rejected', reason);
  if (updated) {
    rejectDialog.value = false;
    rejectTarget.value = null;
    rejectReason.value = '';
  }
};

const remove = async (document: LegalDocument) => {
  const ok = await confirmDialog.confirm({
    title: 'Supprimer le document ?',
    message: `Confirmer la suppression de "${document.title}" ?`,
    confirmText: 'Supprimer',
  });
  if (!ok) return;
  await api.deleteDocument(document.id);
  success.value = 'Document supprimé.';
  await reload();
};

const requestMissing = async () => {
  const payload = {
    title: requestForm.title.trim(),
    type: requestForm.type.trim(),
    message: requestForm.message.trim(),
  };
  console.log('[DocumentsPanel] request missing click', payload);
  if (!payload.title || !payload.type || !payload.message) {
    error.value = 'Titre, type et message sont obligatoires.';
    return;
  }
  const ok = await confirmDialog.confirm({
    message: `Demander le document "${payload.title}" au client ?`,
  });
  if (!ok) return;
  error.value = '';
  success.value = '';
  try {
    await api.requestDocument(props.requestId, payload);
    requestForm.title = '';
    requestForm.type = '';
    requestForm.message = '';
    success.value = 'Demande de document envoyée.';
    await reload();
  } catch (err: any) {
    console.error('[DocumentsPanel] request missing error', err);
    error.value = err?.data?.message || 'Impossible de demander ce document.';
  }
};

</script>

<style scoped>
.documents-panel {
  border: 1px solid rgba(69, 82, 198, 0.14);
  border-radius: 8px;
  padding: 16px;
  background: #fff;
}

.documents-list {
  border: 1px solid #e0e4eb;
  border-radius: 8px;
}

.required-documents {
  display: grid;
  gap: 12px;
}

.document-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 14px;
  padding: 16px;
  border: 1px solid #e0e4eb;
  border-radius: 8px;
  background: #fbfcff;
}

.document-card__icon {
  display: grid;
  width: 44px;
  height: 44px;
  color: #4552c6;
  place-items: center;
  background: #eef0ff;
  border-radius: 8px;
}

.document-card__heading,
.document-card__actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.document-card__heading {
  justify-content: space-between;
}

.document-card__heading strong {
  color: #38464a;
}

.document-card__body p {
  margin: 6px 0 12px;
  color: #667085;
}

.document-card__reason {
  color: #b42318 !important;
  font-weight: 700;
}

.document-card__actions {
  flex-wrap: wrap;
}

.document-card__actions :deep(.v-input) {
  min-width: min(100%, 280px);
  flex: 1 1 280px;
}

.requested-upload-input {
  min-width: min(100%, 220px);
  max-width: 280px;
}

@media (max-width: 720px) {
  .document-card {
    grid-template-columns: 1fr;
  }
}
</style>
