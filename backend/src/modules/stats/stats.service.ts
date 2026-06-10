import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentStatus } from '../../common/enums/payment-status.enum';
import { RequestStatus } from '../../common/enums/request-status.enum';
import { SubscriptionStatus } from '../../common/enums/subscription-status.enum';
import { LegalRequest } from '../requests/entities/legal-request.entity';
import { DomiciliationSubscription } from '../subscriptions/entities/domiciliation-subscription.entity';
import { User } from '../users/entities/user.entity';
import { Payment } from '../payments/entities/payment.entity';

type DashboardPeriod = '7d' | '30d' | '3m' | '12m';

type RawEvolution = {
  bucket: string;
  count: string;
};

type RawServiceDistribution = {
  serviceSlug: string;
  serviceTitle: string;
  categorySlug: string;
  count: string;
};

type RawFormula = {
  formula: string;
  count: string;
  amount: string | null;
};

@Injectable()
export class StatsService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(LegalRequest)
    private readonly requestsRepository: Repository<LegalRequest>,
    @InjectRepository(Payment)
    private readonly paymentsRepository: Repository<Payment>,
    @InjectRepository(DomiciliationSubscription)
    private readonly subscriptionsRepository: Repository<DomiciliationSubscription>,
  ) {}

  async dashboard() {
    const [users, requests, subscriptions, paidRevenue] = await Promise.all([
      this.usersRepository.count(),
      this.requestsRepository.count(),
      this.subscriptionsRepository.count(),
      this.paymentsRepository
        .createQueryBuilder('payment')
        .select('COALESCE(SUM(payment.amount), 0)', 'sum')
        .where('payment.status = :status', { status: PaymentStatus.PAID })
        .getRawOne<{ sum: string }>(),
    ]);

    return {
      users,
      requests,
      subscriptions,
      paidRevenue: paidRevenue?.sum ?? '0.00',
    };
  }

  async dashboardDetails(periodInput?: string) {
    const period = this.normalizePeriod(periodInput);
    const [summary, requestsEvolution, servicesDistribution, domiciliationStats, alerts] = await Promise.all([
      this.dashboard(),
      this.requestsEvolution(period),
      this.servicesDistribution(),
      this.domiciliationStats(),
      this.alerts(),
    ]);

    return {
      summary,
      requestsEvolution,
      servicesDistribution,
      domiciliationStats,
      alerts,
    };
  }

  private async requestsEvolution(period: DashboardPeriod) {
    const { start, unit } = this.periodRange(period);
    const dateFormat = unit === 'month' ? '%Y-%m-01' : '%Y-%m-%d';
    const rows = await this.requestsRepository
      .createQueryBuilder('request')
      .select(`DATE_FORMAT(request.created_at, '${dateFormat}')`, 'bucket')
      .addSelect('COUNT(request.id)', 'count')
      .where('request.createdAt >= :start', { start })
      .groupBy('bucket')
      .orderBy('bucket', 'ASC')
      .getRawMany<RawEvolution>();

    const counts = new Map(rows.map((row) => [row.bucket, Number(row.count)]));
    return this.buildBuckets(start, new Date(), unit).map((bucket) => ({
      label: bucket.label,
      date: bucket.key,
      count: counts.get(bucket.key) ?? 0,
    }));
  }

  private async servicesDistribution() {
    const rows = await this.requestsRepository
      .createQueryBuilder('request')
      .innerJoin('request.service', 'service')
      .innerJoin('service.category', 'category')
      .select('service.slug', 'serviceSlug')
      .addSelect('service.title', 'serviceTitle')
      .addSelect('category.slug', 'categorySlug')
      .addSelect('COUNT(request.id)', 'count')
      .groupBy('service.slug')
      .addGroupBy('service.title')
      .addGroupBy('category.slug')
      .getRawMany<RawServiceDistribution>();

    const groups = new Map<string, number>();
    rows.forEach((row) => {
      const label = this.serviceGroupLabel(row.serviceSlug, row.serviceTitle, row.categorySlug);
      groups.set(label, (groups.get(label) ?? 0) + Number(row.count));
    });

    const total = Array.from(groups.values()).reduce((sum, count) => sum + count, 0);
    return Array.from(groups.entries())
      .map(([label, count]) => ({
        label,
        count,
        percentage: total ? Math.round((count / total) * 1000) / 10 : 0,
      }))
      .sort((left, right) => right.count - left.count);
  }

  private async domiciliationStats() {
    const [formulaRows, active, expired, renewingSoon] = await Promise.all([
      this.subscriptionsRepository
        .createQueryBuilder('subscription')
        .leftJoin('subscription.plan', 'plan')
        .leftJoin('subscription.payments', 'payment', 'payment.status = :paid', { paid: PaymentStatus.PAID })
        .select('COALESCE(plan.title, subscription.formula)', 'formula')
        .addSelect('COUNT(DISTINCT subscription.id)', 'count')
        .addSelect('COALESCE(SUM(COALESCE(payment.amount, subscription.amount, 0)), 0)', 'amount')
        .groupBy('COALESCE(plan.title, subscription.formula)')
        .getRawMany<RawFormula>(),
      this.subscriptionsRepository.count({ where: { status: SubscriptionStatus.ACTIVE } }),
      this.subscriptionsRepository
        .createQueryBuilder('subscription')
        .where('subscription.status = :expired', { expired: SubscriptionStatus.EXPIRED })
        .orWhere('subscription.renewal_date < CURRENT_DATE()')
        .getCount(),
      this.subscriptionsRepository
        .createQueryBuilder('subscription')
        .where('subscription.status = :active', { active: SubscriptionStatus.ACTIVE })
      .andWhere('subscription.renewal_date BETWEEN CURRENT_DATE() AND DATE_ADD(CURRENT_DATE(), INTERVAL 30 DAY)')
        .getCount(),
    ]);

    const totalSubscriptions = formulaRows.reduce((sum, row) => sum + Number(row.count), 0);
    const formulas = formulaRows
      .map((row) => ({
        formula: this.formulaLabel(row.formula),
        count: Number(row.count),
        amount: Number(row.amount ?? 0),
        percentage: totalSubscriptions ? Math.round((Number(row.count) / totalSubscriptions) * 1000) / 10 : 0,
      }))
      .sort((left, right) => right.count - left.count);

    return {
      active,
      expired,
      renewingSoon,
      generatedAmount: formulas.reduce((sum, formula) => sum + formula.amount, 0),
      formulas,
    };
  }

  private async alerts() {
    const [failedPayments, pendingPayments, expiringSubscriptions, untreatedRequests, pendingPaymentRequests] =
      await Promise.all([
        this.paymentsRepository.count({ where: { status: PaymentStatus.FAILED } }),
        this.paymentsRepository.count({ where: { status: PaymentStatus.PENDING } }),
        this.subscriptionsRepository
          .createQueryBuilder('subscription')
          .where('subscription.status = :active', { active: SubscriptionStatus.ACTIVE })
          .andWhere('subscription.renewal_date BETWEEN CURRENT_DATE() AND DATE_ADD(CURRENT_DATE(), INTERVAL 7 DAY)')
          .getCount(),
        this.requestsRepository
          .createQueryBuilder('request')
          .where('request.status = :processing', { processing: RequestStatus.PROCESSING })
          .andWhere('request.updated_at < DATE_SUB(NOW(), INTERVAL 72 HOUR)')
          .getCount(),
        this.requestsRepository
          .createQueryBuilder('request')
          .where('request.status = :pendingPayment', { pendingPayment: RequestStatus.PENDING_PAYMENT })
          .getCount(),
      ]);

    return {
      failedPayments,
      pendingPayments,
      expiringSubscriptions,
      untreatedRequests,
      pendingPaymentRequests,
    };
  }

  private normalizePeriod(period?: string): DashboardPeriod {
    if (period === '7d' || period === '30d' || period === '3m' || period === '12m') {
      return period;
    }
    return '30d';
  }

  private periodRange(period: DashboardPeriod) {
    const start = new Date();
    if (period === '7d') {
      start.setDate(start.getDate() - 6);
      return { start: this.startOfDay(start), unit: 'day' as const };
    }
    if (period === '3m') {
      start.setMonth(start.getMonth() - 2, 1);
      return { start: this.startOfDay(start), unit: 'month' as const };
    }
    if (period === '12m') {
      start.setMonth(start.getMonth() - 11, 1);
      return { start: this.startOfDay(start), unit: 'month' as const };
    }
    start.setDate(start.getDate() - 29);
    return { start: this.startOfDay(start), unit: 'day' as const };
  }

  private buildBuckets(start: Date, end: Date, unit: 'day' | 'month') {
    const buckets: Array<{ key: string; label: string }> = [];
    const cursor = new Date(start);
    while (cursor <= end) {
      const key = unit === 'month' ? this.monthKey(cursor) : this.dateKey(cursor);
      buckets.push({
        key,
        label:
          unit === 'month'
            ? cursor.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' })
            : cursor.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
      });
      if (unit === 'month') {
        cursor.setMonth(cursor.getMonth() + 1, 1);
      } else {
        cursor.setDate(cursor.getDate() + 1);
      }
    }
    return buckets;
  }

  private startOfDay(value: Date) {
    value.setHours(0, 0, 0, 0);
    return value;
  }

  private dateKey(value: Date) {
    return value.toISOString().slice(0, 10);
  }

  private monthKey(value: Date) {
    return `${value.toISOString().slice(0, 7)}-01`;
  }

  private serviceGroupLabel(serviceSlug: string, serviceTitle: string, categorySlug: string) {
    if (serviceSlug.includes('sarl') || serviceSlug.includes('eurl')) return 'Création SARL / EURL';
    if (serviceSlug.includes('sas')) return 'Création SAS / SASU';
    if (serviceSlug.includes('sci')) return 'Création SCI';
    if (serviceSlug.includes('association')) return 'Association';
    if (categorySlug.includes('domiciliation')) return 'Domiciliation';
    if (categorySlug.includes('dissolution')) return 'Dissolution';
    if (categorySlug.includes('modification')) return 'Modification statutaire';
    if (categorySlug.includes('radiation')) return 'Radiation';
    return serviceTitle;
  }

  private formulaLabel(formula: string) {
    const normalized = formula.toLowerCase();
    if (normalized.includes('bi')) return 'Bi-annuel';
    if (normalized.includes('annuel')) return 'Annuel';
    return 'Mensuel';
  }
}
