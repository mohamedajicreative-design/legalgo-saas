import { defineStore } from 'pinia';
import type { ApiResponse, User } from '~/types/api';

type AuthState = {
  user: User | null;
  accessToken: string | null;
  loading: boolean;
};

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
    accessToken: null,
    loading: false,
  }),
  getters: {
    isAuthenticated: (state) => Boolean(state.accessToken),
    isAdmin: (state) => state.user?.role === 'admin',
  },
  actions: {
    hydrate() {
      if (!import.meta.client) return;
      this.accessToken = localStorage.getItem('legalgo_access_token');
      const user = localStorage.getItem('legalgo_user');
      this.user = user ? JSON.parse(user) : null;
    },
    persist() {
      if (!import.meta.client) return;
      if (this.accessToken) localStorage.setItem('legalgo_access_token', this.accessToken);
      if (this.user) localStorage.setItem('legalgo_user', JSON.stringify(this.user));
    },
    async login(payload: { email: string; password: string }) {
      this.loading = true;
      try {
        const api = useApi();
        const response = await api<ApiResponse<{ user: User; accessToken: string }>>('/auth/login', {
          method: 'POST',
          body: payload,
        });
        this.user = response.data.user;
        this.accessToken = response.data.accessToken;
        this.persist();
      } finally {
        this.loading = false;
      }
    },
    async register(payload: { email: string; password: string; phone?: string }) {
      const api = useApi();
      const response = await api<ApiResponse<{ user: User; accessToken: string }>>('/auth/register', {
        method: 'POST',
        body: payload,
      });
      this.user = response.data.user;
      this.accessToken = response.data.accessToken;
      this.persist();
    },
    async refresh() {
      const api = useApi();
      const response = await api<ApiResponse<{ user: User; accessToken: string }>>('/auth/refresh', {
        method: 'POST',
      });
      this.user = response.data.user;
      this.accessToken = response.data.accessToken;
      this.persist();
    },
    async logout(callApi = true, redirectTo = '/login') {
      if (callApi && this.accessToken) {
        const api = useApi();
        await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
      }
      this.user = null;
      this.accessToken = null;
      if (import.meta.client) {
        localStorage.removeItem('legalgo_access_token');
        localStorage.removeItem('legalgo_user');
      }
      if (redirectTo) {
        await navigateTo(redirectTo);
      }
    },
  },
});
