import { defineStore } from 'pinia';
import { legalGoApi } from '~/services/api';
import type { FieldOption, LegalService, Pack, ServiceCategory, ServiceField, ServiceRequiredDocument, ServiceStep } from '~/types/api';

const categoryLabels: Record<string, string> = {
  'creation-entreprise': 'creation-entreprise',
  'creer-mon-entreprise': 'creation-entreprise',
  'dissolution-liquidation': 'dissolution-liquidation',
  domiciliation: 'Domiciliation',
  'modification-statuts': 'modification-statuts',
  radiation: 'Radiation',
};

const aliasesByContext: Record<string, Record<string, string>> = {
  'creer-mon-entreprise': {
    sarl: 'sarl-eurl',
    eurl: 'sarl-eurl',
    sas: 'sasu-sas',
    sasu: 'sasu-sas',
  },
  'creation-entreprise': {
    sarl: 'sarl-eurl',
    eurl: 'sarl-eurl',
    sas: 'sasu-sas',
    sasu: 'sasu-sas',
  },
  'dissolution-liquidation': {
    sarl: 'dissolution-sarl',
    eurl: 'dissolution-eurl',
    sas: 'dissolution-sas',
    sasu: 'dissolution-sasu',
    sci: 'dissolution-sci',
  },
  'modification-statuts': {
    'sas-vers-sarl': 'sas-vers-sarl',
    'sarl-vers-sas': 'sarl-vers-sas',
    'changement-dirigeant': 'changement-dirigeant',
    'changement-de-nom': 'changement-de-nom',
    'transfert-siege': 'transfert-siege-social',
    'transfert-siege-social': 'transfert-siege-social',
    'cession-action': 'cession-action',
  },
  domiciliation: {
    sarl: 'domiciliation-sarl-eurl',
    eurl: 'domiciliation-sarl-eurl',
    'sarl-eurl': 'domiciliation-sarl-eurl',
    sas: 'domiciliation-sasu-sas',
    sasu: 'domiciliation-sasu-sas',
    'sasu-sas': 'domiciliation-sasu-sas',
    sci: 'domiciliation-sci',
  },
  radiation: {
    entreprise: 'radiation-entreprise',
    sarl: 'radiation-sarl',
    eurl: 'radiation-eurl',
    sas: 'radiation-sas',
    sasu: 'radiation-sasu',
    sci: 'radiation-sci',
  },
};

const normalizeOption = (option: FieldOption): FieldOption => option;

const toNumberId = (value: unknown) => Number(value);

const toOptionalNumberId = (value: unknown) => (value === undefined || value === null ? undefined : Number(value));

const normalizeField = (field: ServiceField): ServiceField => ({
  ...field,
  id: toNumberId(field.id),
  fieldName: field.fieldName ?? field.field_name ?? '',
  fieldLabel: field.fieldLabel ?? field.field_label ?? '',
  fieldType: field.fieldType ?? field.field_type ?? 'text',
  options: field.options?.map(normalizeOption) ?? null,
  sortOrder: field.sortOrder ?? field.sort_order ?? 1,
});

const normalizeStep = (step: ServiceStep): ServiceStep => ({
  ...step,
  id: toNumberId(step.id),
  stepOrder: step.stepOrder ?? step.step_order ?? 1,
  fields: [...(step.fields ?? [])].map(normalizeField).sort((a, b) => a.sortOrder - b.sortOrder),
});

const normalizePack = (pack: Pack): Pack => ({
  ...pack,
  id: toNumberId(pack.id),
  serviceId: toOptionalNumberId(pack.serviceId),
  delayDays: pack.delayDays ?? pack.delay_days ?? 0,
});

const normalizeRequiredDocument = (document: ServiceRequiredDocument): ServiceRequiredDocument => ({
  ...document,
  id: toNumberId(document.id),
  serviceId: toNumberId(document.serviceId),
  isRequired: Boolean(document.isRequired),
  active: document.active !== false,
});

const normalizeService = (service: LegalService): LegalService => ({
  ...service,
  id: toNumberId(service.id),
  categoryId: toOptionalNumberId(service.categoryId),
  category: service.category
    ? {
        ...service.category,
        id: toNumberId(service.category.id),
      }
    : undefined,
  packs: [...(service.packs ?? [])].map(normalizePack),
  steps: [...(service.steps ?? [])].map(normalizeStep).sort((a, b) => a.stepOrder - b.stepOrder),
  requiredDocuments: [...(service.requiredDocuments ?? [])].map(normalizeRequiredDocument),
});

export const useServiceStore = defineStore('serviceStore', {
  state: () => ({
    categories: [] as ServiceCategory[],
    services: [] as LegalService[],
    currentService: null as LegalService | null,
    loading: false,
    error: null as string | null,
  }),

  getters: {
    categoryTitle: () => (categoryKey: string) => categoryLabels[categoryKey] ?? categoryKey,
    servicesByCategory: (state) => (categoryKey: string) => {
      const expected = categoryLabels[categoryKey] ?? categoryKey;
      return state.services.filter((service) => service.category?.slug === expected || service.category?.title === expected);
    },
  },

  actions: {
    resolveSlug(slug: string, context?: string) {
      const normalizedSlug = slug.toLowerCase();
      return context ? aliasesByContext[context]?.[normalizedSlug] ?? normalizedSlug : normalizedSlug;
    },

    async fetchCategories() {
      this.loading = true;
      this.error = null;
      try {
        const categories = await legalGoApi().getCategories();
        this.categories = categories.map((category) => ({
          ...category,
          services: category.services?.map(normalizeService) ?? [],
        }));
      } catch {
        this.categories = [];
        this.error = 'Le catalogue LegalGo est momentanément indisponible.';
      } finally {
        this.loading = false;
      }
    },

    async fetchServices(categoryKey?: string) {
      this.loading = true;
      this.error = null;
      try {
        const category = categoryKey ? categoryLabels[categoryKey] ?? categoryKey : undefined;
        const services = await legalGoApi().getServices(category);
        this.services = services.map(normalizeService);
      } catch {
        this.services = [];
        this.error = 'Impossible de charger les services juridiques.';
      } finally {
        this.loading = false;
      }
    },

    async fetchService(slug: string, context?: string) {
      this.loading = true;
      this.error = null;
      const resolvedSlug = this.resolveSlug(slug, context);

      try {
        const service = normalizeService(await legalGoApi().getServiceBySlug(resolvedSlug));
        const [steps, packs, requiredDocuments] = await Promise.all([
          legalGoApi().getServiceSteps(service.id),
          legalGoApi().getServicePacks(service.id),
          legalGoApi().getServiceRequiredDocuments(service.id),
        ]);

        this.currentService = normalizeService({
          ...service,
          steps: steps.map(normalizeStep),
          packs: packs.map(normalizePack),
          requiredDocuments: requiredDocuments.map(normalizeRequiredDocument),
        });
      } catch {
        this.currentService = null;
        this.error = 'Ce service n’est pas disponible pour le moment.';
      } finally {
        this.loading = false;
      }
    },
  },
});
