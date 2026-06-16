import { defineStore } from 'pinia';
import type { AdminListQuery, ApiResponse, LegalRequest, PaginatedResult } from '~/types/api';

const cleanQuery = (query: AdminListQuery = {}) =>
  Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== undefined && value !== null && value !== '' && value !== 'all'),
  );

export const useRequestsStore = defineStore('requests', {
  state: () => ({
    requests: [] as LegalRequest[],
    loading: false,
    adminPagination: {
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 1,
    },
  }),
  actions: {
    async fetchMine() {
      this.loading = true;
      try {
        const api = useApi();
        const response = await api<ApiResponse<LegalRequest[]>>('/requests');
        this.requests = response.data;
      } finally {
        this.loading = false;
      }
    },
    async fetchAdmin(query: AdminListQuery = {}) {
      this.loading = true;
      const api = useApi();
      try {
        const response = await api<ApiResponse<PaginatedResult<LegalRequest>>>('/admin/requests', {
          query: cleanQuery(query),
        });
        this.requests = response.data.items;
        this.adminPagination = {
          total: response.data.total,
          page: response.data.page,
          limit: response.data.limit,
          totalPages: response.data.totalPages,
        };
      } finally {
        this.loading = false;
      }
    },
    async create(payload: { serviceId: number; packId: number }) {
      const api = useApi();
      const response = await api<ApiResponse<LegalRequest>>('/requests', {
        method: 'POST',
        body: payload,
      });
      return response.data;
    },
    async saveAnswers(requestId: number, answers: Record<string, unknown>, currentStep?: number) {
      const api = useApi();
      const body = {
        currentStep,
        answers: Object.entries(answers).map(([fieldName, fieldValue]) => ({
          fieldName,
          fieldValue: String(fieldValue ?? ''),
        })),
      };
      const response = await api<ApiResponse<LegalRequest>>(`/requests/${requestId}/answers`, {
        method: 'PATCH',
        body,
      });
      return response.data;
    },
    async submit(requestId: number) {
      const api = useApi();
      const response = await api<ApiResponse<LegalRequest>>(`/requests/${requestId}/submit`, { method: 'POST' });
      return response.data;
    },
    async checkout(requestId: number) {
      const api = useApi();
      const response = await api<ApiResponse<{ checkoutUrl: string }>>(`/payments/requests/${requestId}/checkout`, {
        method: 'POST',
      });
      return response.data.checkoutUrl;
    },
    async updateAdminStatus(requestId: number, status: string, reason?: string) {
      const api = useApi();
      const payload = { status, reason };
      console.log('[RequestsStore] PATCH /admin/requests/%s/status', requestId, payload);
      const response = await api<ApiResponse<LegalRequest>>(`/admin/requests/${requestId}/status`, {
        method: 'PATCH',
        body: payload,
      });
      console.log('[RequestsStore] status response', response.data);
      const index = this.requests.findIndex((request) => request.id === requestId);
      if (index >= 0) this.requests[index] = response.data;
      return response.data;
    },
  },
});
