import { defineStore } from 'pinia';
import { legalGoApi } from '~/services/api';
import type { CheckoutCustomer, CheckoutResponse, DynamicCheckoutPayload } from '~/types/api';

export const useRequestStore = defineStore('requestStore', {
  state: () => ({
    submitting: false,
    checkout: null as CheckoutResponse | null,
    error: null as string | null,
  }),

  actions: {
    async createCheckout(payload: DynamicCheckoutPayload) {
      this.submitting = true;
      this.error = null;
      try {
        this.checkout = await legalGoApi().createCheckout(payload);
        return this.checkout;
      } catch (error) {
        const apiMessage =
          typeof error === 'object' && error && 'data' in error
            ? (error as { data?: { message?: string | string[] } }).data?.message
            : null;
        const message = Array.isArray(apiMessage)
          ? apiMessage.join(' ')
          : apiMessage || (error instanceof Error && error.message
              ? error.message
              : 'Le paiement n’a pas pu être initialisé. Vérifiez les informations saisies.');
        this.error = message;
        throw new Error(this.error);
      } finally {
        this.submitting = false;
      }
    },

    emptyCustomer(): CheckoutCustomer {
      return {
        profileType: 'individual',
        firstname: '',
        lastname: '',
        email: '',
        phone: '',
        civility: 'Monsieur',
        companyName: '',
        legalForm: '',
        siren: '',
        vatNumber: '',
        address: '',
        contactFullname: '',
        members: [],
      };
    },
  },
});
