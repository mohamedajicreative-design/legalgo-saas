export type ApiResponse<T> = {
  success: boolean;
  data: T;
};

export type PaginatedResult<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type AdminListQuery = {
  search?: string;
  serviceId?: number | string | null;
  status?: string | null;
  paymentStatus?: string | null;
  role?: string | null;
  profileType?: string | null;
  dateFrom?: string | null;
  dateTo?: string | null;
  page?: number;
  limit?: number;
};

export type DashboardPeriod = '7d' | '30d' | '3m' | '12m';

export type AdminDashboardStats = {
  summary: {
    users: number;
    requests: number;
    subscriptions: number;
    paidRevenue: string;
  };
  requestsEvolution: Array<{
    label: string;
    date: string;
    count: number;
  }>;
  servicesDistribution: Array<{
    label: string;
    count: number;
    percentage: number;
  }>;
  domiciliationStats: {
    active: number;
    expired: number;
    renewingSoon: number;
    generatedAmount: number;
    formulas: Array<{
      formula: string;
      count: number;
      amount: number;
      percentage: number;
    }>;
  };
  alerts: {
    failedPayments: number;
    pendingPayments: number;
    expiringSubscriptions: number;
    untreatedRequests: number;
    pendingPaymentRequests: number;
  };
};

export type UserRole = 'client' | 'admin';

export type User = {
  id: number;
  email: string;
  phone?: string;
  role: UserRole;
  status: boolean;
  createdAt?: string;
  requestsCount?: number;
  profiles?: Array<{
    profileType?: ProfileType;
    individualProfile?: {
      civility?: string;
      firstname?: string;
      lastname?: string;
    };
    companyProfile?: {
      companyName?: string;
      legalForm?: string;
      siren?: string;
      vatNumber?: string;
      address?: string;
      members?: CompanyMember[];
    };
  }>;
  requests?: LegalRequest[];
};

export type ProfileType = 'individual' | 'company';

export type CompanyMember = {
  fullname: string;
  role: string;
  percentage: number;
};

export type FieldOption =
  | string
  | {
      label: string;
      value: string | number | boolean;
      description?: string;
      icon?: string;
      badge?: string;
    };

export type Pack = {
  id: number;
  serviceId?: number;
  title: string;
  description?: string;
  price: string | number;
  delayDays: number;
  delay_days?: number;
  benefits?: string[] | null;
  recommended?: boolean;
  active?: boolean;
};

export type ServiceFieldType =
  | 'text'
  | 'email'
  | 'number'
  | 'date'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'choice_card'
  | 'company_search'
  | 'textarea'
  | 'file';

export type ServiceField = {
  id: number;
  fieldName: string;
  field_name?: string;
  fieldLabel: string;
  field_label?: string;
  fieldType: ServiceFieldType;
  field_type?: ServiceFieldType;
  required: boolean;
  options?: FieldOption[] | null;
  sortOrder: number;
  sort_order?: number;
};

export type ServiceStep = {
  id: number;
  title: string;
  stepOrder: number;
  step_order?: number;
  fields: ServiceField[];
};

export type ServiceCategory = {
  id: number;
  title: string;
  slug: string;
  description?: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
  services?: LegalService[];
};

export type LegalService = {
  id: number;
  categoryId?: number;
  title: string;
  slug: string;
  description?: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
  category?: ServiceCategory;
  packs: Pack[];
  steps: ServiceStep[];
  requiredDocuments?: ServiceRequiredDocument[];
};

export type ServiceRequiredDocument = {
  id: number;
  serviceId: number;
  title: string;
  category: string;
  description?: string | null;
  isRequired: boolean;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type LegalRequest = {
  id: number;
  reference: string;
  status: string;
  paymentStatus: string;
  payment_status?: string;
  currentStep: number;
  totalPrice: string;
  customerEmail?: string;
  customerPhone?: string;
  customerFirstname?: string;
  customerLastname?: string;
  user?: User;
  service?: LegalService;
  pack?: Pack;
  domiciliationSubscription?: DomiciliationSubscription | null;
  answers?: Array<{ id: number; fieldName: string; fieldValue?: string | null }>;
  payments?: Payment[];
  documents?: LegalDocument[];
  statusHistory?: Array<{ id: number; oldStatus?: string | null; newStatus: string; reason?: string | null; createdAt: string }>;
  createdAt: string;
};

export type DocumentStatus = 'pending' | 'sent' | 'validated' | 'rejected' | 'official_available';

export type LegalDocument = {
  id: number;
  requestId?: number;
  title: string;
  file?: string | null;
  originalName?: string | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
  type: string;
  status: DocumentStatus;
  rejectionReason?: string | null;
  requestedMessage?: string | null;
  serviceRequiredDocumentId?: number | null;
  requiredDocument?: ServiceRequiredDocument | null;
  createdAt?: string;
  updatedAt?: string;
};

export type RequestDocumentsPayload = {
  requiredDocuments: ServiceRequiredDocument[];
  documents: LegalDocument[];
};

export type CheckoutCustomer = {
  profileType: ProfileType;
  firstname: string;
  lastname: string;
  email: string;
  phone?: string;
  civility?: string;
  companyName?: string;
  legalForm?: string;
  siren?: string;
  vatNumber?: string;
  address?: string;
  contactFullname?: string;
  members?: CompanyMember[];
};

export type DynamicCheckoutPayload = {
  serviceId: number;
  serviceSlug?: string;
  packId?: number;
  customer: CheckoutCustomer;
  answers: Record<string, unknown>;
  domiciliationSubscription?: DomiciliationSubscriptionChoice;
  successUrl?: string;
  cancelUrl?: string;
  contextRoute?: string;
  context?: {
    route?: string;
    step?: string;
    source?: string;
  };
};

export type DomiciliationSubscriptionChoice = {
  key: 'monthly' | 'annual' | 'biannual';
  formula: string;
  amountHt: number;
  billingCycle: 'month' | 'year' | 'two_years';
};

export type CheckoutResponse = {
  checkoutUrl: string;
  sessionId: string;
  requestId?: number;
};

export type CompanySearchResult = {
  name: string;
  siren: string;
  capital: string | null;
  legalForm: string | null;
  vatNumber: string | null;
  address: string | null;
};

export type Payment = {
  id: number;
  amount: string;
  status: string;
  stripeSessionId?: string;
  paymentDate?: string;
  request?: LegalRequest;
};

export type DomiciliationSubscription = {
  id: number;
  formula: string;
  amount?: string | null;
  monthlyPrice: string;
  plan?: {
    id: number;
    key: string;
    title: string;
    amount: string;
    durationMonths: number;
  } | null;
  startDate?: string;
  endDate?: string | null;
  expiresAt?: string | null;
  renewalDate: string;
  status: string;
  user?: User;
  request?: LegalRequest;
  payments?: Array<{ id: number; amount: string; status: string; paidAt?: string }>;
};

export type AppNotification = {
  id: number;
  userId?: number | null;
  roleTarget?: string | null;
  requestId?: number | null;
  type: string;
  title: string;
  message: string;
  readAt?: string | null;
  createdAt: string;
  request?: LegalRequest | null;
};
