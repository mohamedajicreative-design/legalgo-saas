import type { ApiResponse } from '~/types/api';
import { useAuthStore } from '~/stores/auth';

export const unwrap = <T>(response: ApiResponse<T>) => response.data;

export const useApi = () => {
  const config = useRuntimeConfig();
  const auth = useAuthStore();

  return $fetch.create({
    baseURL: config.public.apiBase,
    credentials: 'include',
    onRequest({ options }) {
      if (auth.accessToken) {
        options.headers = {
          ...(options.headers as Record<string, string>),
          Authorization: `Bearer ${auth.accessToken}`,
        };
      }
    },
    async onResponseError({ response }) {
      if (response.status === 401 && auth.accessToken) {
        await auth.logout(false);
      }
    },
  });
};

