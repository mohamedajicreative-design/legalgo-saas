import { defineStore } from 'pinia';
import type { ApiResponse, AppNotification } from '~/types/api';
import { useAuthStore } from '~/stores/auth';

export const useNotificationsStore = defineStore('notifications', {
  state: () => ({
    notifications: [] as AppNotification[],
    loading: false,
    scope: 'client' as 'client' | 'admin',
  }),
  getters: {
    unreadCount: (state) => state.notifications.filter((notification) => !notification.readAt).length,
  },
  actions: {
    async fetchNotifications(scope: 'client' | 'admin' = 'client') {
      const auth = useAuthStore();
      if (!auth.accessToken || (scope === 'admin' && !auth.isAdmin)) {
        this.notifications = [];
        this.scope = scope;
        return;
      }

      this.loading = true;
      this.scope = scope;
      const api = useApi();
      try {
        const endpoint = scope === 'admin' ? '/admin/notifications' : '/notifications';
        const response = await api<ApiResponse<AppNotification[]>>(endpoint);
        this.notifications = response.data;
      } finally {
        this.loading = false;
      }
    },
    async fetchUnreadCount(scope: 'client' | 'admin' = this.scope) {
      await this.fetchNotifications(scope);
      return this.unreadCount;
    },
    async markAsRead(id: number) {
      const api = useApi();
      const endpoint = this.scope === 'admin' ? `/admin/notifications/${id}/read` : `/notifications/${id}/read`;
      await api(endpoint, { method: 'PATCH' });
      const notification = this.notifications.find((item) => item.id === id);
      if (notification) notification.readAt = new Date().toISOString();
    },
    async markAllAsRead() {
      const api = useApi();
      const endpoint = this.scope === 'admin' ? '/admin/notifications/read-all' : '/notifications/read-all';
      await api(endpoint, { method: 'PATCH' });
      const now = new Date().toISOString();
      this.notifications = this.notifications.map((notification) => ({
        ...notification,
        readAt: notification.readAt ?? now,
      }));
    },
  },
});
