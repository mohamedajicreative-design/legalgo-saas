<template>
  <div>
    <div class="d-flex align-end mb-6">
      <div>
        <p class="text-caption text-medium-emphasis mb-1">Documents dossiers</p>
        <h1 class="text-h4 font-weight-bold">Mes documents</h1>
      </div>
      <v-spacer />
      <v-btn color="primary" prepend-icon="mdi-plus" to="/">Nouvelle demande</v-btn>
    </div>

    <v-card class="soft-panel pa-5">
      <v-expansion-panels v-if="requests.requests.length">
        <v-expansion-panel v-for="request in requests.requests" :key="request.id">
          <v-expansion-panel-title>
            <div>
              <strong>{{ request.reference }}</strong>
              <div class="text-caption text-medium-emphasis">
                {{ request.service?.title || 'Demande' }} · {{ request.pack?.title || 'Pack' }}
              </div>
            </div>
          </v-expansion-panel-title>
          <v-expansion-panel-text>
            <DocumentsPanel
              :request-id="request.id"
              :service-id="request.service?.id"
              :request-status="request.status"
              :required-documents="request.service?.requiredDocuments"
              :documents="request.documents"
              @updated="request.documents = $event"
            />
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>

      <v-alert v-else type="info" variant="tonal">
        Aucun dossier disponible pour le moment.
      </v-alert>
    </v-card>
  </div>
</template>

<script setup lang="ts">
import DocumentsPanel from '~/components/dashboard/DocumentsPanel.vue';

definePageMeta({ layout: 'dashboard', middleware: 'auth' });

const requests = useRequestsStore();
await requests.fetchMine();
</script>
