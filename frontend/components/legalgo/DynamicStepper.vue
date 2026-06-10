<template>
  <section class="legalgo-stepper section-band">
    <div class="page-shell">
      <v-skeleton-loader v-if="serviceStore.loading && !service" type="heading, text, card, card" />

      <v-alert v-else-if="serviceStore.error || !service" type="warning" variant="tonal" class="mb-6">
        {{ serviceStore.error || 'Service indisponible.' }}
      </v-alert>

      <template v-else>
        <ProgressHeader
          eyebrow="Parcours LegalGo"
          :title="service.title"
          :subtitle="service.description || 'Complétez votre dossier juridique en ligne.'"
          :current="currentIndex + 1"
          :total="totalSteps"
          :progress="progress"
        />

        <div class="stepper-layout">
          <main class="stepper-main">
            <nav class="step-tabs" aria-label="Progression du dossier">
              <button
                v-for="(label, index) in stepLabels"
                :key="label"
                type="button"
                :class="{ active: index === currentIndex, complete: index < currentIndex }"
                @click="goToReachableStep(index)"
              >
                <span>{{ index + 1 }}</span>
                <strong>{{ label }}</strong>
              </button>
            </nav>

            <v-window v-model="currentIndex" class="step-window">
              <v-window-item v-for="step in businessSteps" :key="step.id">
                <section class="step-panel">
                  <div class="panel-heading">
                    <p>Étape {{ currentIndex + 1 }}</p>
                    <h2>{{ step.title }}</h2>
                  </div>

                  <div class="field-grid">
                    <div
                      v-for="field in step.fields"
                      :key="field.id"
                      :class="['field-slot', fieldLayoutClass(field)]"
                    >
                      <DynamicField
                        v-model="answers[field.fieldName]"
                        :field="field"
                        :error="fieldError(field)"
                        @update:model-value="onFieldValueUpdated(field)"
                        @fill-fields="fillFields"
                      />
                    </div>
                  </div>
                </section>
              </v-window-item>

              <v-window-item v-if="requiresServicePack">
                <section class="step-panel">
                  <div class="panel-heading">
                    <p>Offre</p>
                    <h2>Choisissez votre pack</h2>
                  </div>

                  <div class="pack-grid">
                    <PackCard
                      v-for="pack in service.packs"
                      :key="pack.id"
                      :pack="pack"
                      :selected="selectedPackId === pack.id"
                      @select="selectPack(pack.id)"
                    />
                  </div>

                  <v-alert v-if="packError" class="mt-4" type="error" variant="tonal">
                    {{ packError }}
                  </v-alert>
                </section>
              </v-window-item>

              <v-window-item v-if="requiresDomiciliationSubscription">
                <section class="step-panel">
                  <div class="panel-heading">
                    <p>Domiciliation LegalGo</p>
                    <h2>Choisissez votre formule d’abonnement</h2>
                  </div>

                  <div class="subscription-grid">
                    <button
                      v-for="formula in domiciliationFormulas"
                      :key="formula.key"
                      type="button"
                      class="subscription-card"
                      :class="{ selected: selectedSubscriptionKey === formula.key }"
                      @click="selectSubscription(formula.key)"
                    >
                      <span v-if="formula.badge" class="subscription-badge">{{ formula.badge }}</span>
                      <strong>{{ formula.title }}</strong>
                      <span class="subscription-price">{{ formula.price }}</span>
                      <span class="subscription-note">{{ formula.note }}</span>
                      <ul>
                        <li v-for="benefit in formula.benefits" :key="benefit">
                          <v-icon icon="mdi-check-circle-outline" size="18" />
                          <span>{{ benefit }}</span>
                        </li>
                      </ul>
                    </button>
                  </div>

                  <v-alert v-if="subscriptionError" class="mt-4" type="error" variant="tonal">
                    {{ subscriptionError }}
                  </v-alert>
                </section>
              </v-window-item>

              <v-window-item>
                <section class="step-panel">
                  <div class="panel-heading">
                    <p>Informations client</p>
                    <h2>Vos coordonnées</h2>
                  </div>

                  <div class="profile-switch" aria-label="Type de profil client">
                    <button
                      type="button"
                      :class="{ active: customer.profileType === 'individual' }"
                      @click="customer.profileType = 'individual'"
                    >
                      <v-icon icon="mdi-account-outline" size="22" />
                      <span>Personne physique</span>
                    </button>
                    <button
                      type="button"
                      :class="{ active: customer.profileType === 'company' }"
                      @click="customer.profileType = 'company'"
                    >
                      <v-icon icon="mdi-domain" size="22" />
                      <span>Société</span>
                    </button>
                  </div>

                  <div class="contact-grid">
                    <template v-if="customer.profileType === 'individual'">
                      <v-select
                        class="contact-field contact-field--third"
                        v-model="customer.civility"
                        label="Civilité"
                        :items="['Madame', 'Monsieur']"
                        prepend-inner-icon="mdi-account-badge-outline"
                        color="primary"
                        bg-color="#fbfcff"
                      />
                      <v-text-field
                        class="contact-field contact-field--half"
                        v-model="customer.firstname"
                        label="Prénom"
                        prepend-inner-icon="mdi-account-outline"
                        :error-messages="customerError('firstname')"
                        color="primary"
                        bg-color="#fbfcff"
                        @blur="customerTouched.firstname = true"
                      />
                      <v-text-field
                        class="contact-field contact-field--half"
                        v-model="customer.lastname"
                        label="Nom"
                        prepend-inner-icon="mdi-account-outline"
                        :error-messages="customerError('lastname')"
                        color="primary"
                        bg-color="#fbfcff"
                        @blur="customerTouched.lastname = true"
                      />
                    </template>

                    <template v-else>
                      <CompanyAutocomplete
                        class="contact-field contact-field--full"
                        v-model="customer.companyName"
                        label="Raison sociale"
                        :error="customerError('companyName')[0]"
                        hint="Recherchez la société, puis corrigez les champs si besoin."
                        @blur="customerTouched.companyName = true"
                        @fill-fields="fillCustomerCompany"
                      />
                      <v-text-field
                        class="contact-field contact-field--half"
                        v-model="customer.legalForm"
                        label="Forme juridique"
                        prepend-inner-icon="mdi-office-building-cog-outline"
                        color="primary"
                        bg-color="#fbfcff"
                      />
                      <v-text-field
                        class="contact-field contact-field--half"
                        v-model="customer.siren"
                        label="SIREN"
                        prepend-inner-icon="mdi-identifier"
                        color="primary"
                        bg-color="#fbfcff"
                      />
                      <v-text-field
                        class="contact-field contact-field--half"
                        v-model="customer.vatNumber"
                        label="TVA intracommunautaire"
                        prepend-inner-icon="mdi-receipt-text-outline"
                        color="primary"
                        bg-color="#fbfcff"
                      />
                      <v-textarea
                        class="contact-field contact-field--full"
                        v-model="customer.address"
                        label="Adresse"
                        rows="2"
                        auto-grow
                        prepend-inner-icon="mdi-map-marker-outline"
                        color="primary"
                        bg-color="#fbfcff"
                      />
                      <v-text-field
                        class="contact-field contact-field--full"
                        v-model="customer.contactFullname"
                        label="Représentant / contact principal"
                        prepend-inner-icon="mdi-account-tie-outline"
                        :error-messages="customerError('contactFullname')"
                        color="primary"
                        bg-color="#fbfcff"
                        @blur="customerTouched.contactFullname = true"
                      />
                    </template>

                    <v-text-field
                      class="contact-field contact-field--half"
                      v-model="customer.email"
                      label="Adresse email"
                      type="email"
                      prepend-inner-icon="mdi-email-outline"
                      :error-messages="customerError('email')"
                      color="primary"
                      bg-color="#fbfcff"
                      @blur="customerTouched.email = true"
                    />
                    <v-text-field
                      class="contact-field contact-field--half"
                      v-model="customer.phone"
                      label="Téléphone"
                      prepend-inner-icon="mdi-phone-outline"
                      :error-messages="customerError('phone')"
                      color="primary"
                      bg-color="#fbfcff"
                      @blur="customerTouched.phone = true"
                    />
                  </div>

                  <div v-if="customer.profileType === 'company'" class="members-panel">
                    <div class="members-heading">
                      <div>
                        <p>Membres de société</p>
                        <strong>Associés, dirigeants ou bénéficiaires si nécessaire</strong>
                      </div>
                      <v-btn variant="tonal" color="primary" prepend-icon="mdi-plus" @click="addMember">
                        Ajouter
                      </v-btn>
                    </div>

                    <div v-for="(member, index) in customer.members" :key="index" class="member-row">
                      <v-text-field v-model="member.fullname" label="Nom complet" density="comfortable" />
                      <v-text-field v-model="member.role" label="Rôle" density="comfortable" />
                      <v-text-field
                        v-model.number="member.percentage"
                        label="%"
                        type="number"
                        density="comfortable"
                      />
                      <v-btn icon="mdi-delete-outline" variant="text" color="error" @click="removeMember(index)" />
                    </div>
                  </div>

                  <v-alert class="mt-4" color="primary" variant="tonal" icon="mdi-email-lock-outline">
                    LegalGo crée ou récupère votre compte avant paiement, conserve votre demande en attente de paiement et vous envoie un lien sécurisé pour définir votre mot de passe.
                  </v-alert>
                </section>
              </v-window-item>

              <v-window-item v-if="hasRequiredDocuments">
                <section class="step-panel">
                  <div class="panel-heading">
                    <p>Documents</p>
                    <h2>Pièces à transmettre</h2>
                  </div>

                  <v-alert class="mb-5" color="primary" variant="tonal" icon="mdi-file-lock-outline">
                    Vos documents seront disponibles depuis votre tableau de bord après paiement.
                  </v-alert>

                  <div class="required-documents-grid">
                    <article
                      v-for="document in requiredDocuments"
                      :key="document.id"
                      class="required-document-card"
                    >
                      <div class="required-document-icon">
                        <v-icon icon="mdi-file-document-outline" size="26" />
                      </div>
                      <div>
                        <div class="required-document-heading">
                          <strong>{{ document.title }}</strong>
                          <v-chip size="x-small" :color="document.isRequired ? 'error' : 'primary'" variant="tonal">
                            {{ document.isRequired ? 'Obligatoire' : 'Optionnel' }}
                          </v-chip>
                        </div>
                        <p>{{ document.description || document.category }}</p>
                      </div>
                      <v-chip class="required-document-status" size="small" color="primary" variant="tonal">
                        À gérer dans votre tableau de bord
                      </v-chip>
                    </article>
                  </div>
                </section>
              </v-window-item>
            </v-window>

            <v-alert v-if="requestStore.error" class="mt-4" type="error" variant="tonal">
              {{ requestStore.error }}
            </v-alert>

            <div class="step-actions">
              <v-btn
                variant="tonal"
                color="primary"
                prepend-icon="mdi-arrow-left"
                :disabled="currentIndex === 0 || requestStore.submitting"
                @click="back"
              >
                Retour
              </v-btn>

              <v-spacer />

              <v-btn
                v-if="!isLastStep"
                color="primary"
                append-icon="mdi-arrow-right"
                size="large"
                :disabled="requestStore.submitting"
                @click="next"
              >
                Continuer
              </v-btn>

              <v-btn
                v-else
                color="primary"
                append-icon="mdi-credit-card-outline"
                size="large"
                :loading="requestStore.submitting"
                @click="startCheckout"
              >
                Payer en toute sécurité
              </v-btn>
            </div>
          </main>

          <PaymentSummary
            :service="service"
            :pack="selectedPack"
            :requires-pack="requiresServicePack"
            :subscription="selectedSubscription"
            :answers="answers"
            :checkout-ready="isLastStep"
            :submitting="requestStore.submitting"
            @checkout="startCheckout"
          />
        </div>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import DynamicField from './DynamicField.vue';
import CompanyAutocomplete from './CompanyAutocomplete.vue';
import PackCard from './PackCard.vue';
import PaymentSummary from './PaymentSummary.vue';
import ProgressHeader from './ProgressHeader.vue';
import type { CheckoutCustomer, CompanyMember, DomiciliationSubscriptionChoice, ServiceField } from '~/types/api';

const props = defineProps<{
  slug: string;
  context?: string;
}>();

const serviceStore = useServiceStore();
const requestStore = useRequestStore();
const authStore = useAuthStore();

if (import.meta.client) {
  authStore.hydrate();
}

const currentIndex = ref(0);
const selectedPackId = ref<number | null>(null);
const selectedSubscriptionKey = ref<DomiciliationSubscriptionChoice['key'] | null>(null);
const validationAttempted = ref(false);
const packError = ref('');
const subscriptionError = ref('');
const touched = reactive<Record<string, boolean>>({});
const customerTouched = reactive<Partial<Record<keyof CheckoutCustomer, boolean>>>({
  firstname: false,
  lastname: false,
  email: false,
  phone: false,
  companyName: false,
  contactFullname: false,
});
const customer = reactive<CheckoutCustomer>(requestStore.emptyCustomer());
const answers = reactive<Record<string, unknown>>({});

const service = computed(() => serviceStore.currentService);
const requiredDocuments = computed(() => (service.value?.requiredDocuments ?? []).filter((document) => document.active !== false));
const hasRequiredDocuments = computed(() => requiredDocuments.value.length > 0);
const isDomiciliationService = computed(() => {
  const signals = [
    props.context,
    props.slug,
    service.value?.slug,
    service.value?.category?.slug,
    service.value?.category?.title,
  ]
    .filter(Boolean)
    .map((value) => String(value).toLowerCase());

  return signals.some((value) => value.includes('domiciliation'));
});
const requiresServicePack = computed(() => !isDomiciliationService.value);
const businessSteps = computed(() =>
  (service.value?.steps ?? [])
    .map((step) => ({ ...step, fields: visibleBusinessFields(step.fields) }))
    .filter((step) => step.fields.length > 0),
);
const totalSteps = computed(
  () => businessSteps.value.length + (requiresServicePack.value ? 1 : 0) + 1 + (requiresDomiciliationSubscription.value ? 1 : 0) + (hasRequiredDocuments.value ? 1 : 0),
);
const currentBusinessStep = computed(() => businessSteps.value[currentIndex.value] ?? null);
const packStepIndex = computed(() => businessSteps.value.length);
const subscriptionStepIndex = computed(() => businessSteps.value.length + (requiresServicePack.value ? 1 : 0));
const isPackStep = computed(() => Boolean(requiresServicePack.value && service.value && currentIndex.value === packStepIndex.value));
const isDomiciliationSubscriptionStep = computed(() =>
  Boolean(requiresDomiciliationSubscription.value && service.value && currentIndex.value === subscriptionStepIndex.value),
);
const customerStepIndex = computed(() => subscriptionStepIndex.value + (requiresDomiciliationSubscription.value ? 1 : 0));
const isCustomerStep = computed(() => currentIndex.value === customerStepIndex.value);
const isLastStep = computed(() => currentIndex.value === totalSteps.value - 1);
const progress = computed(() => Math.round(((currentIndex.value + 1) / totalSteps.value) * 100));
const selectedPack = computed(() => (requiresServicePack.value ? service.value?.packs.find((pack) => pack.id === selectedPackId.value) ?? null : null));
const allowedAnswerFieldNames = computed(
  () => new Set(businessSteps.value.flatMap((step) => step.fields.map((field) => field.fieldName))),
);
const stepLabels = computed(() => [
  ...businessSteps.value.map((step) => step.title),
  ...(requiresServicePack.value ? ['Pack'] : []),
  ...(requiresDomiciliationSubscription.value ? ['Abonnement'] : []),
  'Client',
  ...(hasRequiredDocuments.value ? ['Documents'] : []),
]);
const domiciliationFormulas = [
  {
    key: 'monthly',
    title: 'Mensuel',
    price: '15€ HT/mois',
    note: 'Sans engagement',
    formula: 'Mensuel',
    amountHt: 15,
    billingCycle: 'month',
    benefits: [
      'Sans engagement',
      'Adresse professionnelle à Paris',
      'Numérisation du courrier',
      'Réexpédition illimitée',
      'Résiliable à tout moment',
    ],
  },
  {
    key: 'annual',
    title: 'Annuel',
    price: '135€ HT',
    note: '3 mois offerts',
    badge: 'Économie de 45€',
    formula: 'Annuel',
    amountHt: 135,
    billingCycle: 'year',
    benefits: [
      '3 mois offerts',
      'Adresse professionnelle à Paris',
      'Numérisation du courrier',
      'Réexpédition illimitée',
      'Économie de 45€',
    ],
  },
  {
    key: 'biannual',
    title: 'Bi-annuel',
    price: '270€ HT',
    note: '6 mois offerts',
    badge: 'Meilleure économie',
    formula: 'Bi-annuel',
    amountHt: 270,
    billingCycle: 'two_years',
    benefits: [
      'Meilleure économie',
      '6 mois offerts',
      'Adresse professionnelle à Paris',
      'Numérisation du courrier',
      'Réexpédition illimitée',
      'Économie de 90€',
    ],
  },
] satisfies Array<DomiciliationSubscriptionChoice & {
  title: string;
  price: string;
  note: string;
  badge?: string;
  benefits: string[];
}>;
const selectedSubscription = computed(
  () => domiciliationFormulas.find((formula) => formula.key === selectedSubscriptionKey.value) ?? null,
);
const requiresDomiciliationSubscription = computed(() => {
  if (isDomiciliationService.value) {
    return true;
  }

  return Object.values(answers).some((value) => String(value).toLowerCase().includes('domiciliation avec legalgo'));
});

const load = async () => {
  await serviceStore.fetchService(props.slug, props.context);
  resetFlow();
};

await load();

watch(
  () => [props.slug, props.context],
  async () => {
    await load();
  },
);

watch(requiresDomiciliationSubscription, (required) => {
  if (!required) {
    selectedSubscriptionKey.value = null;
    subscriptionError.value = '';
  }
  currentIndex.value = Math.min(currentIndex.value, totalSteps.value - 1);
});

function resetFlow() {
  currentIndex.value = 0;
  validationAttempted.value = false;
  packError.value = '';
  subscriptionError.value = '';
  selectedSubscriptionKey.value = null;

  Object.keys(answers).forEach((key) => delete answers[key]);
  Object.keys(touched).forEach((key) => delete touched[key]);
  Object.assign(customer, requestStore.emptyCustomer());
  Object.keys(customerTouched).forEach((key) => {
    customerTouched[key as keyof CheckoutCustomer] = false;
  });
  prefillCustomerFromAuth();

  selectedPackId.value = null;
}

function prefillCustomerFromAuth() {
  if (!authStore.user) return;

  customer.email = authStore.user.email ?? customer.email;
  customer.phone = authStore.user.phone ?? customer.phone;

  const profile = authStore.user.profiles?.[0];
  if (!profile) return;

  if (profile.companyProfile) {
    customer.profileType = 'company';
    customer.companyName = profile.companyProfile.companyName ?? '';
    customer.legalForm = profile.companyProfile.legalForm ?? '';
    customer.siren = profile.companyProfile.siren ?? '';
    customer.vatNumber = profile.companyProfile.vatNumber ?? '';
    customer.address = profile.companyProfile.address ?? '';
    customer.members = profile.companyProfile.members ?? [];
    return;
  }

  if (profile.individualProfile) {
    customer.profileType = 'individual';
    customer.civility = profile.individualProfile.civility ?? 'Monsieur';
    customer.firstname = profile.individualProfile.firstname ?? '';
    customer.lastname = profile.individualProfile.lastname ?? '';
  }
}

function isDuplicateEmailField(field: ServiceField) {
  const name = field.fieldName.toLowerCase();
  return field.fieldType === 'email' || ['founder_email', 'contact_email', 'requester_email', 'customer_email'].includes(name);
}

function visibleBusinessFields(fields: ServiceField[]) {
  return fields.filter((field) => !isDuplicateEmailField(field) && !isStandaloneDomiciliationPlanField(field));
}

function isStandaloneDomiciliationPlanField(field: ServiceField) {
  return isDomiciliationService.value && field.fieldName.toLowerCase() === 'formula';
}

function touch(fieldName: string) {
  touched[fieldName] = true;
}

async function onFieldValueUpdated(field: ServiceField) {
  touch(field.fieldName);
  await nextTick();
  maybeAutoAdvanceChoiceStep();
}

function fillFields(values: Record<string, unknown>) {
  Object.entries(values).forEach(([key, value]) => {
    if (allowedAnswerFieldNames.value.has(key) && value !== undefined && value !== null && value !== '') {
      answers[key] = value;
      touched[key] = true;
    }
  });

  void nextTick().then(maybeAutoAdvanceChoiceStep);
}

function fillCustomerCompany(values: Record<string, unknown>) {
  if (values.company_name) customer.companyName = String(values.company_name);
  if (values.raison_sociale) customer.companyName = String(values.raison_sociale);
  if (values.legal_form) customer.legalForm = String(values.legal_form);
  if (values.siren) customer.siren = String(values.siren);
  if (values.vat_number) customer.vatNumber = String(values.vat_number);
  if (values.address) customer.address = String(values.address);
  if (values.company_address) customer.address = String(values.company_address);

  fillFields(values);
}

function filteredAnswers() {
  return Object.fromEntries(
    Object.entries(answers).filter(([fieldName, value]) => {
      return allowedAnswerFieldNames.value.has(fieldName) && value !== undefined && value !== null && value !== '';
    }),
  );
}

function fieldLayoutClass(field: ServiceField) {
  const name = field.fieldName.toLowerCase();
  const label = field.fieldLabel.toLowerCase();

  if (field.fieldType === 'choice_card' || field.fieldType === 'radio' || field.fieldType === 'checkbox') {
    return 'field-slot--choice';
  }

  if (field.fieldType === 'textarea' || field.fieldType === 'file' || field.fieldType === 'company_search') {
    return 'field-slot--full';
  }

  const halfWidthSignals = [
    'email',
    'phone',
    'telephone',
    'téléphone',
    'firstname',
    'lastname',
    'prenom',
    'prénom',
    'nom',
    'siren',
    'date',
    'city',
    'ville',
    'postal',
    'zip',
    'capital',
  ];

  if (
    field.fieldType === 'email' ||
    field.fieldType === 'number' ||
    field.fieldType === 'date' ||
    halfWidthSignals.some((signal) => name.includes(signal) || label.includes(signal))
  ) {
    return 'field-slot--half';
  }

  return 'field-slot--full';
}

function addMember() {
  customer.members = [
    ...(customer.members ?? []),
    { fullname: '', role: '', percentage: 0 } satisfies CompanyMember,
  ];
}

function removeMember(index: number) {
  customer.members = (customer.members ?? []).filter((_, memberIndex) => memberIndex !== index);
}

function selectPack(packId: number) {
  selectedPackId.value = packId;
  packError.value = '';
}

function selectSubscription(key: DomiciliationSubscriptionChoice['key']) {
  selectedSubscriptionKey.value = key;
  subscriptionError.value = '';
}

function isEmpty(value: unknown, field: ServiceField) {
  if (field.fieldType === 'checkbox' && field.required) {
    return value !== true;
  }

  return value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
}

function getFieldError(field: ServiceField, force = false) {
  const value = answers[field.fieldName];
  const shouldShow = force || touched[field.fieldName] || validationAttempted.value;

  if (!shouldShow) {
    return '';
  }

  if (field.required && isEmpty(value, field)) {
    return 'Champ obligatoire';
  }

  if (field.fieldType === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) {
    return 'Email invalide';
  }

  return '';
}

function fieldError(field: ServiceField) {
  return getFieldError(field);
}

function validateStep(index = currentIndex.value) {
  const step = businessSteps.value[index];
  if (!step) {
    return true;
  }
  const fields = step.fields;

  validationAttempted.value = true;
  fields.forEach((field) => {
    touched[field.fieldName] = true;
  });

  return fields.every((field) => !getFieldError(field, true));
}

function isChoiceCardOnlyStep(index = currentIndex.value) {
  const step = businessSteps.value[index];
  const fields = step?.fields ?? [];
  return Boolean(fields.length && fields.every((field) => field.fieldType === 'choice_card'));
}

function maybeAutoAdvanceChoiceStep() {
  if (!isChoiceCardOnlyStep() || !validateStep(currentIndex.value)) {
    return;
  }

  currentIndex.value = Math.min(currentIndex.value + 1, totalSteps.value - 1);
}

function validateAllBusinessSteps() {
  const invalidIndex = businessSteps.value.findIndex((step) => {
    const fields = step.fields;
    fields.forEach((field) => {
      touched[field.fieldName] = true;
    });

    return fields.some((field) => getFieldError(field, true));
  });

  if (invalidIndex !== undefined && invalidIndex >= 0) {
    currentIndex.value = invalidIndex;
    validationAttempted.value = true;
    return false;
  }

  return true;
}

function validateCustomer() {
  Object.keys(customerTouched).forEach((key) => {
    customerTouched[key as keyof CheckoutCustomer] = true;
  });

  const requiredFields: Array<keyof CheckoutCustomer> =
    customer.profileType === 'company'
      ? ['companyName', 'contactFullname', 'email', 'phone']
      : ['firstname', 'lastname', 'email', 'phone'];

  return requiredFields.every((field) => !customerError(field).length);
}

function customerError(field: keyof CheckoutCustomer) {
  if (!customerTouched[field]) {
    return [];
  }

  const requiredIndividual = customer.profileType === 'individual' && ['firstname', 'lastname', 'email', 'phone'].includes(field);
  const requiredCompany = customer.profileType === 'company' && ['companyName', 'contactFullname', 'email', 'phone'].includes(field);

  if ((requiredIndividual || requiredCompany) && !customer[field]) {
    return ['Champ obligatoire'];
  }

  if (field === 'email' && customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) {
    return ['Email invalide'];
  }

  if (field === 'phone' && customer.phone && !/^(?:\+?\d[\d .-]{7,18})$/.test(customer.phone)) {
    return ['Téléphone invalide'];
  }

  return [];
}

function next() {
  if (currentBusinessStep.value && !validateStep()) {
    return;
  }

  if (isPackStep.value && !selectedPackId.value) {
    packError.value = 'Choisissez un pack avant de continuer.';
    return;
  }

  if (isDomiciliationSubscriptionStep.value && !selectedSubscriptionKey.value) {
    subscriptionError.value = 'Choisissez une formule de domiciliation avant de continuer.';
    return;
  }

  if (isCustomerStep.value && !validateCustomer()) {
    return;
  }

  packError.value = '';
  subscriptionError.value = '';
  currentIndex.value = Math.min(currentIndex.value + 1, totalSteps.value - 1);
}

function back() {
  currentIndex.value = Math.max(currentIndex.value - 1, 0);
}

function goToReachableStep(index: number) {
  if (index <= currentIndex.value) {
    currentIndex.value = index;
  }
}

async function startCheckout() {
  if (!service.value) {
    return;
  }

  if (!validateAllBusinessSteps()) {
    return;
  }

  if (requiresServicePack.value && !selectedPackId.value) {
    currentIndex.value = packStepIndex.value;
    packError.value = 'Choisissez un pack avant de payer.';
    return;
  }

  if (requiresDomiciliationSubscription.value && !selectedSubscription.value) {
    currentIndex.value = subscriptionStepIndex.value;
    subscriptionError.value = 'Choisissez une formule de domiciliation avant de payer.';
    return;
  }

  if (!validateCustomer()) {
    currentIndex.value = customerStepIndex.value;
    return;
  }

  const origin = window.location.origin;
  try {
    const members = (customer.members ?? []).filter((member) => member.fullname && member.role);
    const checkout = await requestStore.createCheckout({
      serviceId: service.value.id,
      serviceSlug: service.value.slug,
      packId: selectedPackId.value ?? undefined,
      customer: { ...customer, members },
      answers: filteredAnswers(),
      domiciliationSubscription: selectedSubscription.value
        ? {
            key: selectedSubscription.value.key,
            formula: selectedSubscription.value.formula,
            amountHt: selectedSubscription.value.amountHt,
            billingCycle: selectedSubscription.value.billingCycle,
          }
        : undefined,
      successUrl: `${origin}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: window.location.href,
      contextRoute: props.context ?? window.location.pathname,
    });

    if (checkout.checkoutUrl) {
      window.location.href = checkout.checkoutUrl;
    }
  } catch {
    currentIndex.value = totalSteps.value - 1;
  }
}
</script>

<style scoped>
.legalgo-stepper {
  min-height: calc(100vh - 72px);
  background:
    linear-gradient(180deg, rgba(247, 249, 252, 0.96) 0%, #ffffff 62%),
    linear-gradient(120deg, #edf1f5 0%, #fff7ec 48%, #eef8f4 100%);
}

.legalgo-stepper :deep(.page-shell) {
  width: min(1260px, calc(100vw - 40px));
}

.stepper-layout {
  display: grid;
  gap: 22px;
  align-items: start;
  margin-top: 18px;
  justify-content: center;
  grid-template-columns: minmax(0, 840px) minmax(300px, 360px);
}

.stepper-main {
  min-width: 0;
}

.step-tabs {
  display: grid;
  gap: 8px;
  margin-bottom: 14px;
  padding: 8px;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid rgba(215, 220, 229, 0.86);
  border-radius: 8px;
  grid-template-columns: repeat(auto-fit, minmax(132px, 1fr));
  box-shadow: 0 14px 36px rgba(56, 70, 74, 0.06);
  backdrop-filter: blur(12px);
}

.step-tabs button {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 50px;
  padding: 8px 10px;
  color: #667085;
  text-align: left;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: background 160ms ease, border-color 160ms ease, box-shadow 160ms ease, color 160ms ease;
}

.step-tabs button.active,
.step-tabs button.complete {
  color: #38464a;
  background: #ffffff;
  border-color: rgba(69, 82, 198, 0.18);
  box-shadow: 0 10px 24px rgba(69, 82, 198, 0.1);
}

.step-tabs button span {
  display: grid;
  width: 28px;
  height: 28px;
  color: #4552c6;
  place-items: center;
  background: #eef0ff;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 800;
  flex: 0 0 auto;
}

.step-tabs button strong {
  font-size: 13px;
  line-height: 1.35;
}

.step-panel {
  min-height: 460px;
  padding: clamp(22px, 3vw, 34px);
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(215, 220, 229, 0.9);
  border-radius: 8px;
  box-shadow: 0 22px 60px rgba(56, 70, 74, 0.08);
}

.panel-heading {
  margin-bottom: 24px;
  padding-bottom: 18px;
  border-bottom: 1px solid #edf0f5;
}

.panel-heading p {
  margin: 0 0 6px;
  color: #667085;
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
}

.panel-heading h2 {
  margin: 0;
  color: #38464a;
  font-size: clamp(24px, 2.5vw, 32px);
  line-height: 1.14;
}

.field-grid,
.contact-grid {
  display: grid;
  gap: 16px 18px;
  grid-template-columns: repeat(12, minmax(0, 1fr));
}

.field-slot,
.contact-field {
  min-width: 0;
  grid-column: 1 / -1;
}

.field-slot--half,
.contact-field--half {
  grid-column: span 6;
}

.contact-field--third {
  grid-column: span 6;
}

.field-slot--choice,
.field-slot--full,
.contact-field--full {
  grid-column: 1 / -1;
}

.profile-switch {
  display: grid;
  gap: 10px;
  margin-bottom: 18px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.profile-switch button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 58px;
  color: #38464a;
  background: #fff;
  border: 1px solid #d7dce5;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 800;
  transition: border-color 160ms ease, box-shadow 160ms ease, background 160ms ease;
}

.profile-switch button.active {
  color: #4552c6;
  background: #f4f6ff;
  border-color: rgba(69, 82, 198, 0.36);
  box-shadow: 0 14px 34px rgba(69, 82, 198, 0.12);
}

.members-panel {
  display: grid;
  gap: 12px;
  margin-top: 16px;
  padding: 16px;
  background: #fbfcff;
  border: 1px solid #e0e4eb;
  border-radius: 8px;
}

.members-heading,
.member-row {
  display: grid;
  gap: 12px;
  align-items: center;
}

.members-heading {
  grid-template-columns: minmax(0, 1fr) auto;
}

.members-heading p {
  margin: 0 0 4px;
  color: #667085;
  font-size: 12px;
  font-weight: 900;
  text-transform: uppercase;
}

.members-heading strong {
  color: #38464a;
  font-size: 14px;
}

.member-row {
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) 90px auto;
}

.pack-grid {
  display: grid;
  gap: 16px;
  align-items: stretch;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.subscription-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.subscription-card {
  position: relative;
  display: grid;
  gap: 12px;
  min-height: 330px;
  padding: 22px;
  color: #38464a;
  text-align: left;
  background: linear-gradient(180deg, #ffffff 0%, #f8f9fc 100%);
  border: 1px solid #e0e4eb;
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease, background 160ms ease;
}

.subscription-card:hover,
.subscription-card.selected {
  border-color: #4552c6;
  box-shadow: 0 22px 54px rgba(69, 82, 198, 0.14);
  transform: translateY(-2px);
}

.subscription-card.selected {
  background: linear-gradient(180deg, #ffffff 0%, #f3f5ff 100%);
}

.subscription-card strong {
  font-size: 21px;
}

.subscription-price {
  color: #4552c6;
  font-size: 28px;
  font-weight: 900;
}

.subscription-note {
  color: #667085;
  font-weight: 800;
}

.subscription-badge {
  justify-self: start;
  padding: 6px 10px;
  color: #4552c6;
  background: #eef0ff;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 900;
}

.subscription-card ul {
  display: grid;
  gap: 9px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.subscription-card li {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  color: #38464a;
  font-size: 13px;
  line-height: 1.45;
}

.subscription-card :deep(.v-icon) {
  color: #4552c6;
  flex: 0 0 auto;
}

.required-documents-grid {
  display: grid;
  gap: 14px;
}

.required-document-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 14px;
  padding: 18px;
  background: linear-gradient(180deg, #ffffff 0%, #fbfcff 100%);
  border: 1px solid #e0e4eb;
  border-radius: 8px;
  box-shadow: 0 14px 34px rgba(56, 70, 74, 0.05);
}

.required-document-icon {
  display: grid;
  width: 48px;
  height: 48px;
  color: #4552c6;
  place-items: center;
  background: #eef0ff;
  border-radius: 8px;
}

.required-document-heading {
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
}

.required-document-heading strong {
  color: #38464a;
  font-size: 16px;
}

.required-document-card p {
  margin: 6px 0 14px;
  color: #667085;
  font-size: 14px;
}

.required-document-status {
  grid-column: 1 / -1;
  justify-self: start;
}

.step-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
  padding: 14px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(215, 220, 229, 0.9);
  border-radius: 8px;
  box-shadow: 0 14px 34px rgba(56, 70, 74, 0.06);
  backdrop-filter: blur(12px);
}

.step-actions :deep(.v-btn) {
  min-height: 48px;
  font-weight: 800;
}

@media (max-width: 1040px) {
  .stepper-layout {
    grid-template-columns: 1fr;
  }

  .pack-grid,
  .subscription-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .legalgo-stepper :deep(.page-shell) {
    width: min(100% - 24px, 1380px);
  }

  .field-grid,
  .contact-grid {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }

  .field-slot,
  .field-slot--half,
  .field-slot--choice,
  .field-slot--full,
  .contact-field,
  .contact-field--half,
  .contact-field--third,
  .contact-field--full {
    grid-column: 1 / -1;
  }

  .step-panel {
    padding: 20px;
    min-height: auto;
  }

  .step-tabs {
    grid-template-columns: 1fr;
  }

  .profile-switch,
  .member-row,
  .members-heading,
  .pack-grid,
  .subscription-grid,
  .required-document-card {
    grid-template-columns: 1fr;
  }

  .step-actions {
    align-items: stretch;
    flex-direction: column;
  }

  .step-actions :deep(.v-spacer) {
    display: none;
  }
}
</style>
