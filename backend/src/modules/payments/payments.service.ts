import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import Stripe from 'stripe';
import { Repository } from 'typeorm';
import { PaymentStatus } from '../../common/enums/payment-status.enum';
import { ProfileType } from '../../common/enums/profile-type.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RequestsService } from '../requests/requests.service';
import { DomiciliationPlan } from '../subscriptions/entities/domiciliation-plan.entity';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { UsersService } from '../users/users.service';
import { AdminPaymentsQueryDto } from './dto/admin-payments-query.dto';
import { CreateDynamicCheckoutDto } from './dto/create-dynamic-checkout.dto';
import { Payment } from './entities/payment.entity';

type CheckoutDomiciliationSubscription = NonNullable<CreateDynamicCheckoutDto['domiciliationSubscription']>;

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly stripe: Stripe;

  constructor(
    private readonly config: ConfigService,
    private readonly requestsService: RequestsService,
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    private readonly notificationsService: NotificationsService,
    private readonly subscriptionsService: SubscriptionsService,
    @InjectRepository(Payment)
    private readonly paymentsRepository: Repository<Payment>,
  ) {
    this.stripe = new Stripe(this.config.get<string>('stripe.secretKey') ?? '');
  }

  async createCheckoutSession(requestId: number, userId: number, successUrl?: string, cancelUrl?: string) {
    const request = await this.requestsService.findByIdOrFail(requestId, userId, UserRole.CLIENT);
    if (request.paymentStatus === PaymentStatus.PAID) {
      throw new BadRequestException('Request is already paid');
    }

    let payment = await this.paymentsRepository.findOne({
      where: {
        requestId: request.id,
        status: PaymentStatus.PENDING,
      },
      order: { id: 'DESC' },
    });

    payment = await this.paymentsRepository.save(
      payment
        ? {
            ...payment,
            amount: request.totalPrice,
          }
        : this.paymentsRepository.create({
            requestId: request.id,
            amount: request.totalPrice,
            status: PaymentStatus.PENDING,
          }),
    );

    if (this.useMockCheckout()) {
      payment.stripeSessionId = `cs_test_mock_${payment.id}_${Date.now()}`;
      await this.paymentsRepository.save(payment);

      return {
        checkoutUrl: this.mockCheckoutUrl(request.id, payment.stripeSessionId),
        sessionId: payment.stripeSessionId,
        requestId: request.id,
      };
    }

    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: request.user?.email ?? request.customerEmail ?? undefined,
      success_url:
        successUrl ??
        `${this.config.get<string>('app.frontendUrl')}/payment/success?session_id={CHECKOUT_SESSION_ID}&request=${request.id}`,
      cancel_url:
        cancelUrl ??
        `${this.config.get<string>('app.frontendUrl')}/dashboard/requests?payment=cancelled&request=${request.id}`,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: this.config.get<string>('stripe.currency') ?? 'eur',
            unit_amount: Math.round(Number(request.totalPrice) * 100),
            product_data: {
              name: `${request.service.title} - ${request.pack.title}`,
              description: request.reference,
            },
          },
        },
      ],
      metadata: {
        requestId: String(request.id),
        paymentId: String(payment.id),
        reference: request.reference,
      },
    });

    payment.stripeSessionId = session.id;
    await this.paymentsRepository.save(payment);

    if (!session.url) {
      throw new BadRequestException('Stripe did not return a checkout URL');
    }

    return { checkoutUrl: session.url, sessionId: session.id, requestId: request.id };
  }

  async createDynamicCheckout(dto: CreateDynamicCheckoutDto) {
    try {
    const serviceId = dto.serviceId ?? dto.service_id;
    const packId = dto.packId ?? dto.pack_id;
    const customerEmail = dto.customer?.email ?? dto.customerEmail ?? dto.customer_email;
    const customerPhone = dto.customer?.phone ?? dto.customerPhone ?? dto.customer_phone;
    const standaloneDomiciliation = this.isStandaloneDomiciliationCheckout(dto);
    this.logger.log(
      `Checkout payload received serviceId=${serviceId ?? 'none'} serviceSlug=${dto.serviceSlug ?? 'none'} packId=${packId ?? 'none'} customerEmail=${customerEmail ?? 'none'} contextRoute=${dto.contextRoute ?? dto.context_route ?? dto.context?.route ?? 'none'} answers=${Object.keys(dto.answers ?? {}).length}`,
    );

    if ((!standaloneDomiciliation && ((!serviceId && !dto.serviceSlug) || !packId)) || !customerEmail || !dto.customer?.profileType) {
      throw new BadRequestException('Missing checkout data');
    }

    if (standaloneDomiciliation && !dto.domiciliationSubscription) {
      throw new BadRequestException('Domiciliation subscription is required');
    }

    const temporaryPasswordHash = await bcrypt.hash(
      randomBytes(32).toString('base64url'),
      this.config.get<number>('security.bcryptRounds') ?? 12,
    );
    const client = await this.usersService.findOrCreateClientFromStepper({
      email: customerEmail,
      phone: customerPhone,
      passwordHash: temporaryPasswordHash,
      profileType: dto.customer.profileType,
      civility: dto.customer.civility,
      firstname: dto.customer.firstname,
      lastname: dto.customer.lastname,
      companyName: dto.customer.companyName,
      legalForm: dto.customer.legalForm,
      siren: dto.customer.siren,
      vatNumber: dto.customer.vatNumber,
      address: dto.customer.address,
      contactFullname: dto.customer.contactFullname,
      members: dto.customer.members,
    });
    this.logger.log(`Checkout client ready userId=${client.user.id} created=${client.created}`);

    if (standaloneDomiciliation) {
      const reset = await this.createPasswordResetForUser(client.user.id);
      await this.mailService.sendRequestCreated(client.user.email, {
        resetUrl: `${this.config.get<string>('app.frontendUrl')}/reset-password?token=${reset.token}`,
        expiresAt: reset.expiresAt,
        reference: 'Domiciliation LegalGo',
        serviceTitle: 'Domiciliation LegalGo',
        packTitle: dto.domiciliationSubscription?.formula ?? 'Abonnement',
        isNewClient: client.created,
      });

      return this.createDomiciliationOnlyCheckoutSession(
        client.user.id,
        customerEmail,
        dto.domiciliationSubscription!,
        dto.successUrl,
        dto.cancelUrl,
      );
    }

    const request = await this.requestsService.createPendingPayment({
      userId: client.user.id,
      serviceId,
      serviceSlug: dto.serviceSlug,
      packId: packId!,
      customerEmail,
      customerPhone,
      customerFirstname: dto.customer?.firstname,
      customerLastname: dto.customer?.lastname,
      contextRoute: dto.contextRoute ?? dto.context_route ?? dto.context?.route ?? dto.serviceSlug ?? null,
    });
    this.logger.log(
      `Checkout request created requestId=${request.id} reference=${request.reference} serviceId=${request.serviceId} packId=${request.packId}`,
    );

    const answers = this.enrichCheckoutAnswers(dto, request);
    if (Object.keys(answers).length) {
      await this.requestsService.saveCheckoutAnswers(request.id, answers);
      this.logger.log(`Checkout answers saved requestId=${request.id} count=${Object.keys(answers).length}`);
    }

    const reset = await this.createPasswordResetForUser(client.user.id);
    await this.mailService.sendStepperAccountCreated(client.user.email, {
      resetUrl: `${this.config.get<string>('app.frontendUrl')}/reset-password?token=${reset.token}`,
      expiresAt: reset.expiresAt,
      reference: request.reference,
      serviceTitle: request.service.title,
      packTitle: request.pack.title,
      isNewClient: client.created,
    });
    await this.mailService.sendPendingPaymentAdminNotification(this.adminNotificationRecipient(), {
      reference: request.reference,
      serviceTitle: request.service.title,
      packTitle: request.pack.title,
      customerEmail,
      customerPhone,
      createdAt: request.createdAt,
    });

    const checkout = await this.createAnonymousCheckoutSession(
      request.id,
      customerEmail,
      dto.successUrl,
      dto.cancelUrl,
      dto.domiciliationSubscription,
    );
    this.logger.log(`Checkout session created requestId=${request.id} sessionId=${checkout.sessionId}`);
    return checkout;
    } catch (error) {
      const details = error instanceof Error ? error.message : String(error);
      this.logger.error(`Checkout preparation failed: ${details}`, error instanceof Error ? error.stack : undefined);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException({
        success: false,
        message: 'Impossible de préparer le paiement.',
        details,
      });
    }
  }

  listMine(userId: number) {
    return this.paymentsRepository.find({
      where: { request: { userId } },
      relations: ['request', 'request.service', 'request.pack'],
      order: { id: 'DESC' },
    });
  }

  async listAll(query: AdminPaymentsQueryDto = {}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const builder = this.paymentsRepository
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.request', 'request')
      .leftJoinAndSelect('request.user', 'user')
      .leftJoinAndSelect('request.service', 'service')
      .leftJoinAndSelect('request.pack', 'pack');

    if (query.search?.trim()) {
      const search = `%${query.search.trim().toLowerCase()}%`;
      builder.andWhere(
        `(
          LOWER(COALESCE(request.reference, '')) LIKE :search
          OR LOWER(COALESCE(user.email, request.customerEmail, '')) LIKE :search
          OR LOWER(COALESCE(payment.stripeSessionId, '')) LIKE :search
        )`,
        { search },
      );
    }

    if (query.status) {
      builder.andWhere('payment.status = :status', { status: query.status });
    }

    if (query.serviceId) {
      builder.andWhere('request.serviceId = :serviceId', { serviceId: query.serviceId });
    }

    if (query.dateFrom) {
      builder.andWhere('COALESCE(payment.payment_date, request.created_at) >= :dateFrom', {
        dateFrom: `${query.dateFrom} 00:00:00`,
      });
    }

    if (query.dateTo) {
      builder.andWhere('COALESCE(payment.payment_date, request.created_at) <= :dateTo', {
        dateTo: `${query.dateTo} 23:59:59`,
      });
    }

    const [items, total] = await builder
      .orderBy('payment.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async handleWebhook(rawBody: Buffer, signature: string) {
    const event = this.stripe.webhooks.constructEvent(
      rawBody,
      signature,
      this.config.get<string>('stripe.webhookSecret') ?? '',
    );

    if (event.type === 'checkout.session.completed') {
      await this.confirmCheckoutSession(event.data.object);
    }

    if (event.type === 'checkout.session.expired') {
      await this.cancelCheckoutSession(event.data.object);
    }

    return { received: true };
  }

  async confirmCheckoutSessionById(sessionId: string) {
    if (this.useMockCheckout() && sessionId.startsWith('cs_test_mock_')) {
      return this.confirmPaymentRecord(sessionId);
    }

    const session = await this.stripe.checkout.sessions.retrieve(sessionId);
    if (session.status !== 'complete' || session.payment_status !== 'paid') {
      throw new BadRequestException('Stripe checkout session is not paid');
    }

    return this.confirmCheckoutSession(session);
  }

  private async confirmCheckoutSession(session: Stripe.Checkout.Session) {
    return this.confirmPaymentRecord(
      session.id,
      typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id,
      session.metadata ?? undefined,
    );
  }

  private async confirmPaymentRecord(
    stripeSessionId: string,
    stripePaymentIntentId?: string | null,
    metadata?: Stripe.Metadata | null,
  ) {
    const payment = await this.paymentsRepository.findOne({
      where: { stripeSessionId },
      relations: ['request', 'request.user', 'request.service', 'request.pack'],
    });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    if (payment.status === PaymentStatus.PAID) {
      if (!payment.request) {
        return {
          paymentStatus: payment.status,
          subscriptionStatus: 'active',
        };
      }
      return {
        paymentStatus: payment.status,
        requestStatus: payment.request.status,
        request: await this.requestsService.findByIdOrFail(payment.requestId!),
      };
    }

    if (!payment.request) {
      payment.status = PaymentStatus.PAID;
      payment.paymentDate = new Date();
      payment.stripePaymentIntentId = stripePaymentIntentId;
      await this.paymentsRepository.save(payment);

      const subscription = await this.createStandaloneDomiciliationSubscription(metadata, stripeSessionId);
      await this.notificationsService.createForAdmin({
        requestId: null,
        type: 'payment_confirmed',
        title: 'Paiement confirmé',
        message: `Paiement confirmé pour un abonnement domiciliation seul.`,
      });
      return {
        paymentStatus: payment.status,
        subscriptionStatus: subscription.status,
        subscription,
      };
    }

    const user = payment.request.user;
    if (!user) {
      throw new BadRequestException('Request user is missing');
    }
    const request = await this.requestsService.markPaid(payment.requestId!);

    payment.status = PaymentStatus.PAID;
    payment.paymentDate = new Date();
    payment.stripePaymentIntentId = stripePaymentIntentId;
    await this.paymentsRepository.save(payment);

    await this.createDomiciliationSubscriptionIfNeeded(request, metadata);

    await this.mailService.sendPaymentConfirmation(user.email, {
      reference: request.reference,
      serviceTitle: request.service.title,
      packTitle: request.pack.title,
      loginUrl: `${this.config.get<string>('app.frontendUrl')}/login`,
    });

    return {
      paymentStatus: payment.status,
      requestStatus: request.status,
      request,
    };
  }

  private async cancelCheckoutSession(session: Stripe.Checkout.Session) {
    const payment = await this.paymentsRepository.findOne({
      where: { stripeSessionId: session.id },
      relations: ['request'],
    });
    if (!payment || payment.status === PaymentStatus.PAID) {
      return payment;
    }

    payment.status = PaymentStatus.CANCELLED;
    await this.paymentsRepository.save(payment);
    if (payment.requestId) {
      await this.requestsService.markPaymentCancelled(payment.requestId);
    }
    await this.notificationsService.createForAdmin({
      requestId: payment.requestId ?? null,
      type: 'payment_failed',
      title: 'Paiement non finalisé',
      message: payment.request?.reference
        ? `Le paiement du dossier ${payment.request.reference} n’a pas été finalisé.`
        : `Un paiement Stripe n’a pas été finalisé.`,
    });
    return payment;
  }

  private async createAnonymousCheckoutSession(
    requestId: number,
    customerEmail: string,
    successUrl?: string,
    cancelUrl?: string,
    domiciliationSubscription?: CheckoutDomiciliationSubscription,
  ) {
    const request = await this.requestsService.findByIdOrFail(requestId);
    const pricedSubscription = domiciliationSubscription
      ? await this.pricedDomiciliationChoice(domiciliationSubscription)
      : undefined;
    const totalAmount = this.checkoutAmount(request.totalPrice, pricedSubscription);
    const payment = await this.paymentsRepository.save(
      this.paymentsRepository.create({
        requestId: request.id,
        amount: totalAmount.toFixed(2),
        status: PaymentStatus.PENDING,
      }),
    );
    this.logger.log(`Checkout payment created requestId=${request.id} paymentId=${payment.id} amount=${payment.amount}`);

    if (this.useMockCheckout()) {
      payment.stripeSessionId = `cs_test_mock_${payment.id}_${Date.now()}`;
      await this.paymentsRepository.save(payment);
      this.logger.log(`Checkout mock session created requestId=${request.id} paymentId=${payment.id} sessionId=${payment.stripeSessionId}`);

      return {
        checkoutUrl: this.mockCheckoutUrl(request.id, payment.stripeSessionId),
        sessionId: payment.stripeSessionId,
        requestId: request.id,
      };
    }

    let session: Stripe.Checkout.Session;
    try {
      session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: customerEmail,
      success_url:
        successUrl ??
        `${this.config.get<string>('app.frontendUrl')}/payment/success?session_id={CHECKOUT_SESSION_ID}&request=${request.id}`,
      cancel_url: cancelUrl ?? `${this.config.get<string>('app.frontendUrl')}/?payment=cancelled&request=${request.id}`,
      line_items: this.checkoutLineItems(request, pricedSubscription),
      metadata: {
        requestId: String(request.id),
        paymentId: String(payment.id),
        reference: request.reference,
        ...this.domiciliationMetadata(pricedSubscription),
      },
      });
    } catch (error) {
      this.logger.error(
        `Stripe session creation failed requestId=${request.id} paymentId=${payment.id}`,
        error instanceof Error ? error.stack : JSON.stringify(error),
      );
      throw error;
    }

    payment.stripeSessionId = session.id;
    await this.paymentsRepository.save(payment);
    this.logger.log(`Stripe session created requestId=${request.id} paymentId=${payment.id} sessionId=${session.id}`);

    if (!session.url) {
      throw new BadRequestException('Stripe did not return a checkout URL');
    }

    return { checkoutUrl: session.url, sessionId: session.id, requestId: request.id };
  }

  private async createDomiciliationOnlyCheckoutSession(
    userId: number,
    customerEmail: string,
    domiciliationSubscription: CheckoutDomiciliationSubscription,
    successUrl?: string,
    cancelUrl?: string,
  ) {
    const plan = await this.domiciliationPlanFromChoice(domiciliationSubscription);
    const amount = Number(plan.amount);
    const payment = await this.paymentsRepository.save(
      this.paymentsRepository.create({
        requestId: null,
        amount: amount.toFixed(2),
        status: PaymentStatus.PENDING,
      }),
    );

    if (this.useMockCheckout()) {
      payment.stripeSessionId = `cs_test_mock_${payment.id}_${Date.now()}`;
      await this.paymentsRepository.save(payment);

      return {
        checkoutUrl: this.mockDomiciliationCheckoutUrl(payment.stripeSessionId),
        sessionId: payment.stripeSessionId,
      };
    }

    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: customerEmail,
      success_url:
        successUrl ??
        `${this.config.get<string>('app.frontendUrl')}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl ?? `${this.config.get<string>('app.frontendUrl')}/domiciliation?payment=cancelled`,
      line_items: [this.domiciliationLineItem(plan, domiciliationSubscription)],
      metadata: {
        checkoutKind: 'domiciliation_only',
        paymentId: String(payment.id),
        userId: String(userId),
        ...this.domiciliationMetadata({ ...domiciliationSubscription, amountHt: amount }),
      },
    });

    payment.stripeSessionId = session.id;
    await this.paymentsRepository.save(payment);

    if (!session.url) {
      throw new BadRequestException('Stripe did not return a checkout URL');
    }

    return { checkoutUrl: session.url, sessionId: session.id };
  }

  private async createPasswordResetForUser(userId: number) {
    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const minutes = this.config.get<number>('security.passwordResetExpiresMinutes') ?? 60;
    const expiresAt = new Date(Date.now() + minutes * 60 * 1000);
    await this.usersService.updatePasswordReset(userId, tokenHash, expiresAt);
    return { token, expiresAt };
  }

  private useMockCheckout() {
    return (
      this.config.get<boolean>('stripe.mockCheckout') ||
      (this.config.get<string>('app.nodeEnv') !== 'production' &&
        (this.config.get<string>('stripe.secretKey') ?? '').includes('replace_me'))
    );
  }

  private enrichCheckoutAnswers(dto: CreateDynamicCheckoutDto, request: Awaited<ReturnType<RequestsService['findByIdOrFail']>>) {
    const allowedFields = new Set(
      request.service.steps.flatMap((step) => step.fields.map((field) => field.fieldName)),
    );
    const answers: Record<string, unknown> = { ...(dto.answers ?? {}) };
    Object.keys(answers).forEach((fieldName) => {
      if (!allowedFields.has(fieldName)) {
        delete answers[fieldName];
      }
    });

    if (dto.customer?.profileType === ProfileType.COMPANY) {
      this.setAnswerIfAllowed(answers, allowedFields, 'company_name', dto.customer.companyName);
      this.setAnswerIfAllowed(answers, allowedFields, 'raison_sociale', dto.customer.companyName);
      this.setAnswerIfAllowed(answers, allowedFields, 'siren', dto.customer.siren);
      this.setAnswerIfAllowed(answers, allowedFields, 'legal_form', dto.customer.legalForm);
      this.setAnswerIfAllowed(answers, allowedFields, 'vat_number', dto.customer.vatNumber);
      this.setAnswerIfAllowed(answers, allowedFields, 'address', dto.customer.address);
      this.setAnswerIfAllowed(answers, allowedFields, 'company_address', dto.customer.address);
    }
    return answers;
  }

  private setAnswerIfAllowed(
    answers: Record<string, unknown>,
    allowedFields: Set<string>,
    fieldName: string,
    value?: string | null,
  ) {
    if (allowedFields.has(fieldName) && value && !answers[fieldName]) {
      answers[fieldName] = value;
    }
  }

  private adminNotificationRecipient() {
    return (
      this.config.get<string>('mail.adminTo') ||
      this.config.get<string>('mail.fromEmail') ||
      'owayss.2015@gmail.com'
    );
  }

  private mockCheckoutUrl(requestId: number, sessionId: string) {
    return `${this.config.get<string>('app.frontendUrl')}/payment/success?payment=test&request=${requestId}&session_id=${encodeURIComponent(sessionId)}`;
  }

  private checkoutLineItems(
    request: Awaited<ReturnType<RequestsService['findByIdOrFail']>>,
    domiciliationSubscription?: CheckoutDomiciliationSubscription,
  ): Stripe.Checkout.SessionCreateParams.LineItem[] {
    const currency = this.config.get<string>('stripe.currency') ?? 'eur';
    const items: Stripe.Checkout.SessionCreateParams.LineItem[] = [
      {
        quantity: 1,
        price_data: {
          currency,
          unit_amount: Math.round(Number(request.totalPrice) * 100),
          product_data: {
            name: `${request.service.title} - ${request.pack.title}`,
            description: request.reference,
          },
        },
      },
    ];

    if (domiciliationSubscription) {
      items.push(this.domiciliationLineItemFromChoice(domiciliationSubscription));
    }

    return items;
  }

  private checkoutAmount(totalPrice: string, domiciliationSubscription?: CheckoutDomiciliationSubscription) {
    return Number(totalPrice) + Number(domiciliationSubscription?.amountHt ?? 0);
  }

  private domiciliationMetadata(domiciliationSubscription?: CheckoutDomiciliationSubscription): Record<string, string> {
    if (!domiciliationSubscription) {
      return {};
    }

    return {
      domiciliationSubscriptionKey: domiciliationSubscription.key,
      domiciliationSubscriptionFormula: domiciliationSubscription.formula,
      domiciliationSubscriptionAmountHt: String(domiciliationSubscription.amountHt),
      domiciliationSubscriptionBillingCycle: domiciliationSubscription.billingCycle,
    };
  }

  private domiciliationLineItemFromChoice(
    domiciliationSubscription: CheckoutDomiciliationSubscription,
  ): Stripe.Checkout.SessionCreateParams.LineItem {
    const currency = this.config.get<string>('stripe.currency') ?? 'eur';
    return {
      quantity: 1,
      price_data: {
        currency,
        unit_amount: Math.round(Number(domiciliationSubscription.amountHt) * 100),
        product_data: {
          name: `Domiciliation LegalGo - ${domiciliationSubscription.formula}`,
          description: this.subscriptionPeriodLabel(domiciliationSubscription.billingCycle),
        },
      },
    };
  }

  private domiciliationLineItem(
    plan: DomiciliationPlan,
    domiciliationSubscription: CheckoutDomiciliationSubscription,
  ): Stripe.Checkout.SessionCreateParams.LineItem {
    return this.domiciliationLineItemFromChoice({
      ...domiciliationSubscription,
      formula: plan.title,
      amountHt: Number(plan.amount),
    });
  }

  private async createDomiciliationSubscriptionIfNeeded(
    request: Awaited<ReturnType<RequestsService['findByIdOrFail']>>,
    metadata?: Stripe.Metadata | null,
  ) {
    if (!metadata?.domiciliationSubscriptionFormula || !metadata.domiciliationSubscriptionBillingCycle) {
      return;
    }

    await this.subscriptionsService.createFromPaidRequest({
      userId: request.userId,
      requestId: request.id,
      planKey: metadata.domiciliationSubscriptionKey,
      formula: metadata.domiciliationSubscriptionFormula,
      billingCycle: metadata.domiciliationSubscriptionBillingCycle as 'month' | 'year' | 'two_years',
      paidAmount: Number(metadata.domiciliationSubscriptionAmountHt ?? 0),
      stripeSubscriptionId: metadata.stripeSubscriptionId ?? null,
    });
  }

  private async createStandaloneDomiciliationSubscription(
    metadata?: Stripe.Metadata | null,
    stripeSessionId?: string,
  ) {
    const resolvedMetadata = metadata ?? (await this.mockDomiciliationMetadata(stripeSessionId));
    if (!resolvedMetadata?.userId || !resolvedMetadata.domiciliationSubscriptionFormula || !resolvedMetadata.domiciliationSubscriptionBillingCycle) {
      throw new BadRequestException('Domiciliation checkout metadata is missing');
    }
    const stripeSubscriptionId =
      'stripeSubscriptionId' in resolvedMetadata ? resolvedMetadata.stripeSubscriptionId : null;

    return this.subscriptionsService.createStandaloneFromPaidCheckout({
      userId: Number(resolvedMetadata.userId),
      planKey: resolvedMetadata.domiciliationSubscriptionKey,
      formula: resolvedMetadata.domiciliationSubscriptionFormula,
      billingCycle: resolvedMetadata.domiciliationSubscriptionBillingCycle as 'month' | 'year' | 'two_years',
      paidAmount: Number(resolvedMetadata.domiciliationSubscriptionAmountHt ?? 0),
      stripeSubscriptionId: stripeSubscriptionId ?? stripeSessionId ?? null,
    });
  }

  private async mockDomiciliationMetadata(stripeSessionId?: string) {
    if (!stripeSessionId?.startsWith('cs_test_mock_domiciliation_')) {
      return null;
    }
    const parts = stripeSessionId.split('_');
    const userId = parts[5];
    const planKey = parts[6];
    if (!userId || !planKey) {
      return null;
    }
    const plan = await this.subscriptionsService.findActivePlanByKey(planKey);
    const billingCycle = planKey === 'biannual' ? 'two_years' : planKey === 'annual' ? 'year' : 'month';
    return {
      userId,
      domiciliationSubscriptionKey: plan.key,
      domiciliationSubscriptionFormula: plan.title,
      domiciliationSubscriptionAmountHt: String(plan.amount),
      domiciliationSubscriptionBillingCycle: billingCycle,
    };
  }

  private async domiciliationPlanFromChoice(choice: CheckoutDomiciliationSubscription) {
    return this.subscriptionsService.findActivePlanByKey(choice.key);
  }

  private async pricedDomiciliationChoice(choice: CheckoutDomiciliationSubscription) {
    const plan = await this.domiciliationPlanFromChoice(choice);
    return {
      ...choice,
      formula: plan.title,
      amountHt: Number(plan.amount),
    };
  }

  private isStandaloneDomiciliationCheckout(dto: CreateDynamicCheckoutDto) {
    if (!dto.domiciliationSubscription) {
      return false;
    }
    const packId = dto.packId ?? dto.pack_id;
    const signals = [
      dto.serviceSlug,
      dto.contextRoute,
      dto.context_route,
      dto.context?.route,
      dto.context?.source,
    ]
      .filter(Boolean)
      .map((value) => String(value).toLowerCase());

    return !packId || signals.some((value) => value.includes('domiciliation'));
  }

  private subscriptionPeriodLabel(billingCycle: CheckoutDomiciliationSubscription['billingCycle']) {
    if (billingCycle === 'two_years') {
      return 'Abonnement bi-annuel';
    }
    if (billingCycle === 'year') {
      return 'Abonnement annuel';
    }
    return 'Abonnement mensuel';
  }

  private mockDomiciliationCheckoutUrl(sessionId: string) {
    return `${this.config.get<string>('app.frontendUrl')}/payment/success?payment=test&session_id=${encodeURIComponent(sessionId)}`;
  }
}
