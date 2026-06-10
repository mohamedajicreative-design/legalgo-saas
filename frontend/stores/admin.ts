import { defineStore } from 'pinia';
import type {
  AdminListQuery,
  AdminDashboardStats,
  ApiResponse,
  DashboardPeriod,
  User,
  DomiciliationSubscription,
  PaginatedResult,
  Payment,
} from '~/types/api';

type Stats = {
  users: number;
  requests: number;
  subscriptions: number;
  paidRevenue: string;
};

const emptyPagination = () => ({
  total: 0,
  page: 1,
  limit: 20,
  totalPages: 1,
});

const cleanQuery = (query: AdminListQuery = {}) =>
  Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== undefined && value !== null && value !== '' && value !== 'all'),
  );

export const useAdminStore = defineStore('admin', {
  state: () => ({
    stats: null as Stats | null,
    payments: [] as Payment[],
    subscriptions: [] as DomiciliationSubscription[],
    users: [] as User[],
    dashboardStats: null as AdminDashboardStats | null,
    paymentsPagination: emptyPagination(),
    usersPagination: emptyPagination(),
    dashboardLoading: false,
    paymentsLoading: false,
    usersLoading: false,
  }),

  actions: {
    async fetchStats() {
      const api = useApi();
      const response = await api<ApiResponse<Stats>>('/admin/stats');
      this.stats = response.data;
    },

    async fetchDashboardStats(period: DashboardPeriod = '30d') {
      this.dashboardLoading = true;
      const api = useApi();
      try {
        const response = await api<ApiResponse<AdminDashboardStats>>('/admin/stats/dashboard', {
          query: { period },
        });
        this.dashboardStats = response.data;
        this.stats = response.data.summary;
        return response.data;
      } finally {
        this.dashboardLoading = false;
      }
    },

    async fetchPayments(query: AdminListQuery = {}) {
      this.paymentsLoading = true;
      const api = useApi();
      try {
        const response = await api<ApiResponse<PaginatedResult<Payment>>>('/admin/payments', {
          query: cleanQuery(query),
        });
        this.payments = response.data.items;
        this.paymentsPagination = {
          total: response.data.total,
          page: response.data.page,
          limit: response.data.limit,
          totalPages: response.data.totalPages,
        };
      } finally {
        this.paymentsLoading = false;
      }
    },

    async fetchSubscriptions(query: { plan?: string; status?: string } = {}) {
      const api = useApi();
      const response = await api<ApiResponse<DomiciliationSubscription[]>>('/admin/subscriptions', {
        query: cleanQuery(query),
      });
      this.subscriptions = response.data;
    },

    async fetchUsers(query: AdminListQuery = {}) {
      this.usersLoading = true;
      const api = useApi();
      try {
        const response = await api<ApiResponse<PaginatedResult<User>>>('/admin/users', {
          query: cleanQuery(query),
        });
        this.users = response.data.items;
        this.usersPagination = {
          total: response.data.total,
          page: response.data.page,
          limit: response.data.limit,
          totalPages: response.data.totalPages,
        };
      } finally {
        this.usersLoading = false;
      }
    },
  },
});
