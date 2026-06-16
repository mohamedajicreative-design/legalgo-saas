import type {
  ApiResponse,
  CheckoutResponse,
  CompanySearchResult,
  DynamicCheckoutPayload,
  LegalDocument,
  LegalService,
  Pack,
  RequestDocumentsPayload,
  ServiceRequiredDocument,
  ServiceCategory,
  ServiceStep,
} from '~/types/api';

type ApiClient = ReturnType<typeof useApi>;

const unwrap = <T>(response: ApiResponse<T> | T): T => {
  if (response && typeof response === 'object' && 'data' in response) {
    return (response as ApiResponse<T>).data;
  }

  return response as T;
};

export const legalGoApi = (api: ApiClient = useApi()) => ({
  async getCategories() {
    return unwrap(await api<ApiResponse<ServiceCategory[]>>('/service-categories'));
  },

  async getServices(category?: string) {
    return unwrap(
      await api<ApiResponse<LegalService[]>>('/services', {
        query: category ? { category } : undefined,
      }),
    );
  },

  async getServiceBySlug(slug: string) {
    return unwrap(await api<ApiResponse<LegalService>>(`/services/${slug}`));
  },

  async getServiceSteps(serviceId: number) {
    return unwrap(await api<ApiResponse<ServiceStep[]>>(`/services/${serviceId}/steps`));
  },

  async getServicePacks(serviceId: number) {
    return unwrap(await api<ApiResponse<Pack[]>>(`/services/${serviceId}/packs`));
  },

  async getServiceRequiredDocuments(serviceId: number) {
    return unwrap(await api<ApiResponse<ServiceRequiredDocument[]>>(`/services/${serviceId}/required-documents`));
  },

  async getAdminServiceRequiredDocuments(serviceId: number) {
    return unwrap(await api<ApiResponse<ServiceRequiredDocument[]>>(`/admin/services/${serviceId}/required-documents`));
  },

  async createRequiredDocument(serviceId: number, payload: Partial<ServiceRequiredDocument>) {
    return unwrap(
      await api<ApiResponse<ServiceRequiredDocument>>(`/admin/services/${serviceId}/required-documents`, {
        method: 'POST',
        body: payload,
      }),
    );
  },

  async updateRequiredDocument(documentId: number, payload: Partial<ServiceRequiredDocument>) {
    return unwrap(
      await api<ApiResponse<ServiceRequiredDocument>>(`/admin/required-documents/${documentId}`, {
        method: 'PUT',
        body: payload,
      }),
    );
  },

  async deleteRequiredDocument(documentId: number) {
    return unwrap(
      await api<ApiResponse<{ deleted: boolean }>>(`/admin/required-documents/${documentId}`, {
        method: 'DELETE',
      }),
    );
  },

  async createCheckout(payload: DynamicCheckoutPayload) {
    return unwrap(
      await api<ApiResponse<CheckoutResponse>>('/payments/checkout', {
        method: 'POST',
        body: payload,
      }),
    );
  },

  async confirmStripeSession(sessionId: string) {
    return unwrap(
      await api<ApiResponse<{ paymentStatus: string; requestStatus?: string; subscriptionStatus?: string; request?: unknown; subscription?: unknown }>>(
        `/payments/stripe/session/${encodeURIComponent(sessionId)}/confirm`,
        { method: 'POST' },
      ),
    );
  },

  async searchCompanies(query: string, signal?: AbortSignal) {
    return unwrap(
      await api<ApiResponse<CompanySearchResult[]>>('/companies/search', {
        query: { q: query },
        signal,
      }),
    );
  },

  async getRequestDocuments(requestId: number | string): Promise<RequestDocumentsPayload> {
    const response = unwrap(
      await api<ApiResponse<LegalDocument[] | RequestDocumentsPayload>>(`/requests/${requestId}/documents`),
    );
    return Array.isArray(response)
      ? { documents: response, requiredDocuments: [] }
      : {
          documents: response.documents ?? [],
          requiredDocuments: response.requiredDocuments ?? [],
        };
  },

  async uploadDocument(formData: FormData) {
    return unwrap(
      await api<ApiResponse<LegalDocument>>('/documents/upload', {
        method: 'POST',
        body: formData,
      }),
    );
  },

  async downloadDocument(document: LegalDocument) {
    const blob = await api<Blob>(`/documents/${document.id}/download`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement('a');
    link.href = url;
    link.download = document.originalName || document.title || `document-${document.id}`;
    link.click();
    URL.revokeObjectURL(url);
  },

  async updateDocumentStatus(documentId: number, payload: { status: string; rejectionReason?: string }) {
    const url = `/admin/documents/${documentId}/status`;
    console.log('[legalGoApi] PATCH', url, payload);
    try {
      const response = await api<ApiResponse<LegalDocument>>(url, {
        method: 'PATCH',
        body: payload,
      });
      console.log('[legalGoApi] document status response', response);
      return unwrap(response);
    } catch (error) {
      console.error('[legalGoApi] document status error', error);
      throw error;
    }
  },

  async requestDocument(requestId: number, payload: { title: string; type: string; message: string }) {
    const url = `/admin/requests/${requestId}/documents/request`;
    console.log('[legalGoApi] POST', url, payload);
    try {
      const response = await api<ApiResponse<LegalDocument>>(url, {
        method: 'POST',
        body: payload,
      });
      console.log('[legalGoApi] request document response', response);
      return unwrap(response);
    } catch (error) {
      console.error('[legalGoApi] request document error', error);
      throw error;
    }
  },

  async deleteDocument(documentId: number) {
    return unwrap(
      await api<ApiResponse<{ deleted: boolean }>>(`/admin/documents/${documentId}`, {
        method: 'DELETE',
      }),
    );
  },
});
