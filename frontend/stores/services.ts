import { defineStore } from 'pinia';
import type { ApiResponse, LegalService, Pack, ServiceCategory } from '~/types/api';

export const useServicesStore = defineStore('services', {
  state: () => ({
    services: [] as LegalService[],
    current: null as LegalService | null,
    loading: false,
    error: null as string | null,
    categories: [] as ServiceCategory[],
  }),
  actions: {
    async fetchAll(admin = false) {
      this.loading = true;
      this.error = null;
      try {
        const api = useApi();
        const response = await api<ApiResponse<LegalService[]>>(admin ? '/admin/legal-services' : '/legal-services');
        this.services = response.data;
      } catch {
        this.services = [];
        this.error = 'Le catalogue est momentanément indisponible.';
      } finally {
        this.loading = false;
      }
    },
    async fetchBySlug(slug: string) {
      this.loading = true;
      this.error = null;
      try {
        const api = useApi();
        const response = await api<ApiResponse<LegalService>>(`/legal-services/${slug}`);
        this.current = response.data;
      } catch {
        this.current = null;
        this.error = 'Service momentanément indisponible.';
      } finally {
        this.loading = false;
      }
    },
    async fetchCategories() {
      const api = useApi();
      const response = await api<ApiResponse<ServiceCategory[]>>('/service-categories');
      this.categories = response.data;
    },
    async createService(payload: Partial<LegalService> & { categoryId: number }) {
      const api = useApi();
      const response = await api<ApiResponse<LegalService>>('/admin/services', {
        method: 'POST',
        body: payload,
      });
      this.services.unshift(response.data);
      return response.data;
    },
    async updateService(id: number, payload: Partial<LegalService> & { categoryId?: number }) {
      const api = useApi();
      const response = await api<ApiResponse<LegalService>>(`/admin/services/${id}`, {
        method: 'PUT',
        body: payload,
      });
      const index = this.services.findIndex((service) => service.id === id);
      if (index >= 0) this.services[index] = response.data;
      return response.data;
    },
    async deleteService(id: number) {
      const api = useApi();
      const response = await api<ApiResponse<{ deleted?: boolean; deactivated?: boolean; message?: string }>>(
        `/admin/services/${id}`,
        { method: 'DELETE' },
      );
      await this.fetchAll(true);
      return response.data;
    },
    async createPack(payload: Omit<Pack, 'id'>) {
      const api = useApi();
      const response = await api<ApiResponse<Pack>>('/admin/packs', {
        method: 'POST',
        body: payload,
      });
      await this.fetchAll(true);
      return response.data;
    },
    async updatePack(id: number, payload: Partial<Pack>) {
      const api = useApi();
      const response = await api<ApiResponse<Pack>>(`/admin/packs/${id}`, {
        method: 'PUT',
        body: payload,
      });
      await this.fetchAll(true);
      return response.data;
    },
    async deletePack(id: number) {
      const api = useApi();
      const response = await api<ApiResponse<{ deleted?: boolean; deactivated?: boolean; message?: string }>>(`/admin/packs/${id}`, {
        method: 'DELETE',
      });
      await this.fetchAll(true);
      return response.data;
    },
  },
});
