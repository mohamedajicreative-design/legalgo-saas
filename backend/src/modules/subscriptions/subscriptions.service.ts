import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentStatus } from '../../common/enums/payment-status.enum';
import { MailService } from '../mail/mail.service';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { UpdateSubscriptionStatusDto } from './dto/update-subscription-status.dto';
import { DomiciliationPlan } from './entities/domiciliation-plan.entity';
import { DomiciliationSubscription } from './entities/domiciliation-subscription.entity';
import { SubscriptionPayment } from './entities/subscription-payment.entity';

type BillingCycle = 'month' | 'year' | 'two_years';

export type CreatePaidDomiciliationSubscriptionInput = {
  userId: number;
  requestId?: number | null;
  planKey?: string | null;
  formula: string;
  billingCycle: BillingCycle;
  paidAmount: number;
  stripeSubscriptionId?: string | null;
};

export type AdminSubscriptionsQuery = {
  plan?: string;
  status?: string;
};

@Injectable()
export class SubscriptionsService {
  constructor(
    private readonly mailService: MailService,
    @InjectRepository(DomiciliationPlan)
    private readonly plansRepository: Repository<DomiciliationPlan>,
    @InjectRepository(DomiciliationSubscription)
    private readonly subscriptionsRepository: Repository<DomiciliationSubscription>,
    @InjectRepository(SubscriptionPayment)
    private readonly subscriptionPaymentsRepository: Repository<SubscriptionPayment>,
  ) {}

  listMine(userId: number) {
    return this.subscriptionsRepository.find({
      where: { userId },
      relations: ['plan', 'request', 'request.service', 'request.pack', 'payments'],
      order: { renewalDate: 'ASC' },
    });
  }

  listAll(query: AdminSubscriptionsQuery = {}) {
    const builder = this.subscriptionsRepository
      .createQueryBuilder('subscription')
      .leftJoinAndSelect('subscription.user', 'user')
      .leftJoinAndSelect('subscription.plan', 'plan')
      .leftJoinAndSelect('subscription.request', 'request')
      .leftJoinAndSelect('request.service', 'service')
      .leftJoinAndSelect('request.pack', 'pack')
      .leftJoinAndSelect('subscription.payments', 'payments')
      .orderBy('subscription.renewalDate', 'ASC');

    if (query.plan && query.plan !== 'all') {
      builder.andWhere('(plan.key = :plan OR LOWER(subscription.formula) LIKE :planLike)', {
        plan: query.plan,
        planLike: `%${query.plan.toLowerCase()}%`,
      });
    }

    if (query.status && query.status !== 'all') {
      builder.andWhere('subscription.status = :status', { status: query.status });
    }

    return builder.getMany();
  }

  async findMineOrFail(id: number, userId: number) {
    const subscription = await this.findByIdOrFail(id);
    if (subscription.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }
    return subscription;
  }

  async findByIdOrFail(id: number) {
    const subscription = await this.subscriptionsRepository.findOne({
      where: { id },
      relations: ['user', 'plan', 'request', 'request.service', 'request.pack', 'payments'],
    });
    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }
    return subscription;
  }

  async create(dto: CreateSubscriptionDto) {
    const subscription = await this.subscriptionsRepository.save(
      this.subscriptionsRepository.create({
        userId: dto.userId,
        requestId: dto.requestId,
        formula: dto.formula,
        amount: dto.amount?.toFixed(2) ?? dto.monthlyPrice.toFixed(2),
        monthlyPrice: dto.monthlyPrice.toFixed(2),
        startDate: dto.startDate,
        endDate: dto.endDate,
        renewalDate: dto.renewalDate,
        startedAt: new Date(dto.startDate),
        expiresAt: dto.endDate ?? dto.renewalDate,
      }),
    );
    const loaded = await this.findByIdOrFail(subscription.id);
    if (loaded.user?.email) {
      await this.mailService.sendSubscriptionCreated(loaded.user.email, {
        formula: loaded.formula,
        renewalDate: loaded.renewalDate,
      });
    }
    return loaded;
  }

  async findActivePlanByKey(key: string) {
    const plan = await this.plansRepository.findOne({ where: { key, active: true } });
    if (!plan) {
      throw new NotFoundException('Domiciliation plan not found');
    }
    return plan;
  }

  async createFromPaidRequest(dto: CreatePaidDomiciliationSubscriptionInput & { requestId: number }) {
    return this.createFromPaidCheckout(dto);
  }

  async createStandaloneFromPaidCheckout(dto: CreatePaidDomiciliationSubscriptionInput) {
    return this.createFromPaidCheckout({ ...dto, requestId: null });
  }

  async createFromPaidCheckout(dto: CreatePaidDomiciliationSubscriptionInput) {
    const existing = await this.findExistingPaidCheckoutSubscription(dto);
    if (existing) {
      return existing;
    }

    const plan = await this.findPlan(dto.planKey, dto.formula);
    const startDate = new Date();
    const renewalDate = new Date(startDate);
    renewalDate.setMonth(renewalDate.getMonth() + this.durationMonths(dto.billingCycle, plan));

    const monthlyPrice = dto.billingCycle === 'month' ? dto.paidAmount : dto.paidAmount / (dto.billingCycle === 'two_years' ? 24 : 12);
    const subscription = await this.subscriptionsRepository.save(
      this.subscriptionsRepository.create({
        userId: dto.userId,
        requestId: dto.requestId ?? null,
        planId: plan?.id ?? null,
        formula: plan?.title ?? dto.formula,
        amount: dto.paidAmount.toFixed(2),
        monthlyPrice: monthlyPrice.toFixed(2),
        startDate: this.toDateOnly(startDate),
        endDate: dto.billingCycle === 'month' ? null : this.toDateOnly(renewalDate),
        renewalDate: this.toDateOnly(renewalDate),
        stripeSubscriptionId: dto.stripeSubscriptionId ?? null,
        startedAt: startDate,
        expiresAt: this.toDateOnly(renewalDate),
      }),
    );

    await this.recordPayment(subscription.id, dto.paidAmount.toFixed(2));
    const loaded = await this.findByIdOrFail(subscription.id);
    if (loaded.user?.email) {
      await this.mailService.sendSubscriptionCreated(loaded.user.email, {
        formula: loaded.formula,
        renewalDate: loaded.renewalDate,
      });
    }
    return loaded;
  }

  async updateStatus(id: number, dto: UpdateSubscriptionStatusDto) {
    const subscription = await this.findByIdOrFail(id);
    subscription.status = dto.status;
    return this.subscriptionsRepository.save(subscription);
  }

  async renew(id: number, userId?: number) {
    const subscription = userId ? await this.findMineOrFail(id, userId) : await this.findByIdOrFail(id);
    const currentRenewal = new Date(subscription.renewalDate);
    const nextRenewal = new Date(currentRenewal);
    const planMonths = subscription.plan?.durationMonths;
    if (planMonths) {
      nextRenewal.setMonth(nextRenewal.getMonth() + planMonths);
    } else if (subscription.formula.toLowerCase().includes('annuel')) {
      nextRenewal.setFullYear(nextRenewal.getFullYear() + 1);
    } else {
      nextRenewal.setMonth(nextRenewal.getMonth() + 1);
    }
    subscription.renewalDate = nextRenewal.toISOString().slice(0, 10);
    subscription.expiresAt = subscription.renewalDate;
    const saved = await this.subscriptionsRepository.save(subscription);
    await this.recordPayment(saved.id, saved.monthlyPrice);
    return this.findByIdOrFail(saved.id);
  }

  async sendReminder(id: number) {
    const subscription = await this.findByIdOrFail(id);
    if (subscription.user?.email) {
      await this.mailService.sendSubscriptionReminder(subscription.user.email, {
        formula: subscription.formula,
        renewalDate: subscription.renewalDate,
      });
    }
    return { sent: Boolean(subscription.user?.email) };
  }

  async recordPayment(subscriptionId: number, amount: string) {
    return this.subscriptionPaymentsRepository.save(
      this.subscriptionPaymentsRepository.create({
        subscriptionId,
        amount,
        status: PaymentStatus.PAID,
        paidAt: new Date(),
      }),
    );
  }

  private toDateOnly(value: Date) {
    return value.toISOString().slice(0, 10);
  }

  private async findExistingPaidCheckoutSubscription(dto: CreatePaidDomiciliationSubscriptionInput) {
    if (dto.stripeSubscriptionId) {
      const existing = await this.subscriptionsRepository.findOne({
        where: { stripeSubscriptionId: dto.stripeSubscriptionId },
        relations: ['user', 'plan', 'request', 'request.service', 'request.pack', 'payments'],
      });
      if (existing) return existing;
    }

    if (dto.requestId) {
      return this.subscriptionsRepository.findOne({
        where: { requestId: dto.requestId },
        relations: ['user', 'plan', 'request', 'request.service', 'request.pack', 'payments'],
      });
    }

    return null;
  }

  private async findPlan(planKey?: string | null, formula?: string) {
    const key = planKey ?? this.planKeyFromFormula(formula ?? '');
    if (!key) {
      return null;
    }
    return this.plansRepository.findOne({ where: { key, active: true } });
  }

  private planKeyFromFormula(formula: string) {
    const normalized = formula.toLowerCase();
    if (normalized.includes('bi')) return 'biannual';
    if (normalized.includes('annuel')) return 'annual';
    if (normalized.includes('mensuel')) return 'monthly';
    return null;
  }

  private durationMonths(billingCycle: BillingCycle, plan?: DomiciliationPlan | null) {
    if (plan?.durationMonths) {
      return plan.durationMonths;
    }
    if (billingCycle === 'two_years') return 24;
    if (billingCycle === 'year') return 12;
    return 1;
  }
}
