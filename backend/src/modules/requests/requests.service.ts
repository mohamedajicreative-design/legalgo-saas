import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { PaymentStatus } from '../../common/enums/payment-status.enum';
import { RequestStatus } from '../../common/enums/request-status.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import { LegalServicesService } from '../legal-services/legal-services.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AdminRequestsQueryDto } from './dto/admin-requests-query.dto';
import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestAnswersDto } from './dto/update-request-answers.dto';
import { LegalRequest } from './entities/legal-request.entity';
import { RequestAnswer } from './entities/request-answer.entity';
import { RequestStatusHistory } from './entities/request-status-history.entity';
import { LegalRequestsRepository } from './repositories/legal-requests.repository';

@Injectable()
export class RequestsService {
  private readonly logger = new Logger(RequestsService.name);

  constructor(
    private readonly requestsRepository: LegalRequestsRepository,
    private readonly legalServicesService: LegalServicesService,
    private readonly notificationsService: NotificationsService,
    @InjectRepository(RequestAnswer)
    private readonly answersRepository: Repository<RequestAnswer>,
    @InjectRepository(RequestStatusHistory)
    private readonly historyRepository: Repository<RequestStatusHistory>,
  ) {}

  async create(userId: number, dto: CreateRequestDto) {
    const service = await this.legalServicesService.findByIdOrFail(dto.serviceId);
    if (!service.active) {
      throw new BadRequestException('Service is inactive');
    }

    const pack = service.packs?.find((item) => this.sameId(item.id, dto.packId));
    if (!pack) {
      throw new BadRequestException('Pack does not belong to selected service');
    }

    const request = await this.requestsRepository.save(
      this.requestsRepository.create({
        reference: this.generateReference(),
        userId,
        serviceId: service.id,
        packId: pack.id,
        status: RequestStatus.DRAFT,
        paymentStatus: PaymentStatus.PENDING,
        currentStep: 1,
        totalPrice: pack.price,
      }),
    );

    await this.historyRepository.save(
      this.historyRepository.create({
        requestId: request.id,
        oldStatus: null,
        newStatus: RequestStatus.DRAFT,
        changedById: userId,
      }),
    );

    await this.notificationsService.createForAdmin({
      requestId: request.id,
      type: 'request_created',
      title: 'Nouvelle demande créée',
      message: `Nouvelle demande ${request.reference} créée.`,
    });

    return this.findByIdOrFail(request.id, userId, UserRole.CLIENT);
  }

  async createPendingPayment(dto: {
    userId: number;
    serviceId?: number;
    serviceSlug?: string;
    packId: number;
    customerEmail: string;
    customerPhone?: string | null;
    customerFirstname?: string | null;
    customerLastname?: string | null;
    contextRoute?: string | null;
  }) {
    const service = dto.serviceId
      ? await this.legalServicesService.findByIdOrFail(dto.serviceId)
      : dto.serviceSlug
        ? await this.legalServicesService.findBySlugOrFail(dto.serviceSlug)
        : null;
    if (!service) {
      throw new BadRequestException('Service is required');
    }
    if (!service.active) {
      throw new BadRequestException('Service is inactive');
    }

    const pack = service.packs?.find((item) => this.sameId(item.id, dto.packId) && item.active !== false);
    if (!pack) {
      throw new BadRequestException('Pack does not belong to selected service');
    }

    const request = await this.requestsRepository.save(
      this.requestsRepository.create({
        reference: this.generateReference(),
        userId: dto.userId,
        serviceId: service.id,
        packId: pack.id,
        status: RequestStatus.PENDING_PAYMENT,
        paymentStatus: PaymentStatus.PENDING,
        currentStep: 1,
        totalPrice: pack.price,
        customerEmail: dto.customerEmail,
        customerPhone: dto.customerPhone,
        customerFirstname: dto.customerFirstname,
        customerLastname: dto.customerLastname,
        contextRoute: dto.contextRoute,
      }),
    );

    await this.historyRepository.save(
      this.historyRepository.create({
        requestId: request.id,
        oldStatus: null,
        newStatus: RequestStatus.PENDING_PAYMENT,
        changedById: null,
      }),
    );

    await this.notificationsService.createForAdmin({
      requestId: request.id,
      type: 'request_created',
      title: 'Nouvelle demande créée',
      message: `Nouvelle demande ${request.reference} créée par ${dto.customerEmail}.`,
    });

    return this.findByIdOrFail(request.id);
  }

  listMine(userId: number) {
    return this.requestsRepository.findByUser(userId);
  }

  listAll() {
    return this.requestsRepository.findAll();
  }

  listAdmin(query: AdminRequestsQueryDto) {
    return this.requestsRepository.findAdmin(query);
  }

  async findByIdOrFail(id: number, userId?: number, role?: string) {
    const request = await this.requestsRepository.findById(id);
    if (!request) {
      throw new NotFoundException('Request not found');
    }
    if (role !== UserRole.ADMIN && userId && Number(request.userId) !== Number(userId)) {
      throw new ForbiddenException('Access denied');
    }
    return request;
  }

  async saveAnswers(requestId: number, userId: number, dto: UpdateRequestAnswersDto) {
    const request = await this.findByIdOrFail(requestId, userId, UserRole.CLIENT);
    const allowedFields = new Set(
      request.service.steps.flatMap((step) => step.fields.map((field) => field.fieldName)),
    );
    const incomingNames = dto.answers.map((answer) => answer.fieldName);
    const unknownField = incomingNames.find((fieldName) => !allowedFields.has(fieldName));
    if (unknownField) {
      throw new BadRequestException(`Unknown field: ${unknownField}`);
    }

    if (incomingNames.length) {
      await this.answersRepository.delete({ requestId, fieldName: In(incomingNames) });
      await this.answersRepository.save(
        dto.answers.map((answer) =>
          this.answersRepository.create({
            requestId,
            fieldName: answer.fieldName,
            fieldValue: answer.fieldValue ?? null,
          }),
        ),
      );
    }

    request.currentStep = dto.currentStep ?? request.currentStep;
    await this.requestsRepository.save(request);
    return this.findByIdOrFail(requestId, userId, UserRole.CLIENT);
  }

  async saveCheckoutAnswers(requestId: number, answers: Record<string, unknown>) {
    const request = await this.findByIdOrFail(requestId);
    const allowedFields = new Set(
      request.service.steps.flatMap((step) => step.fields.map((field) => field.fieldName)),
    );
    const entries = Object.entries(answers ?? {});
    const unknownField = entries.find(([fieldName]) => !allowedFields.has(fieldName))?.[0];
    if (unknownField) {
      throw new BadRequestException(`Unknown field: ${unknownField}`);
    }

    if (entries.length) {
      const fieldNames = entries.map(([fieldName]) => fieldName);
      await this.answersRepository.delete({ requestId, fieldName: In(fieldNames) });
      await this.answersRepository.save(
        entries.map(([fieldName, fieldValue]) =>
          this.answersRepository.create({
            requestId,
            fieldName,
            fieldValue: typeof fieldValue === 'string' ? fieldValue : JSON.stringify(fieldValue),
          }),
        ),
      );
    }

    return this.findByIdOrFail(requestId);
  }

  async submit(requestId: number, userId: number) {
    const request = await this.findByIdOrFail(requestId, userId, UserRole.CLIENT);
    const answers = new Map(request.answers.map((answer) => [answer.fieldName, answer.fieldValue]));
    const missingField = request.service.steps
      .flatMap((step) => step.fields)
      .find((field) => field.required && !answers.get(field.fieldName));

    if (missingField) {
      throw new BadRequestException(`Required field missing: ${missingField.fieldLabel}`);
    }

    return this.changeStatus(request.id, RequestStatus.DOCUMENTS_RECEIVED, userId);
  }

  async changeStatus(requestId: number, newStatus: RequestStatus, changedById: number, reason?: string) {
    const request = await this.findByIdOrFail(requestId);
    this.logger.debug(
      `Request status change requested id=${requestId} requested=${newStatus} before=${request.status} payment=${request.paymentStatus}`,
    );
    if (this.isFinalStatus(request.status)) {
      this.logger.warn(`Request status change blocked id=${requestId} reason=final before=${request.status}`);
      throw new BadRequestException('Le dossier est dans un état final et ne peut plus être modifié.');
    }
    if ([RequestStatus.REJECTED, RequestStatus.CANCELLED].includes(newStatus) && !reason?.trim()) {
      throw new BadRequestException('Le motif est obligatoire.');
    }
    if (request.status === newStatus) {
      return request;
    }

    this.assertAllowedTransition(request, newStatus);

    const oldStatus = request.status;
    request.status = newStatus;
    await this.requestsRepository.save(request);

    await this.historyRepository.save(
      this.historyRepository.create({
        requestId,
        oldStatus,
        newStatus,
        changedById,
        reason: [RequestStatus.REJECTED, RequestStatus.CANCELLED].includes(newStatus) ? reason?.trim() ?? null : null,
      }),
    );

    await this.notifyStatusChanged(requestId, newStatus, reason?.trim());
    const updated = await this.findByIdOrFail(requestId);
    this.logger.debug(`Request status changed id=${requestId} before=${oldStatus} after=${updated.status}`);
    return updated;
  }

  async markPaid(requestId: number) {
    const request = await this.findByIdOrFail(requestId);
    const oldStatus = request.status;
    request.paymentStatus = PaymentStatus.PAID;
    request.status = RequestStatus.PROCESSING;
    await this.requestsRepository.save(request);

    if (oldStatus !== RequestStatus.PROCESSING) {
      await this.historyRepository.save(
        this.historyRepository.create({
          requestId,
          oldStatus,
          newStatus: RequestStatus.PROCESSING,
          changedById: request.userId ?? null,
        }),
      );
    }

    if (request.userId) {
      await this.notificationsService.create({
        userId: request.userId,
        requestId: request.id,
        type: 'payment_confirmed',
        title: 'Paiement confirmé',
        message: `Votre paiement pour le dossier ${request.reference} a été confirmé.`,
      });
    }
    await this.notificationsService.createForAdmin({
      requestId: request.id,
      type: 'payment_confirmed',
      title: 'Paiement confirmé',
      message: `Paiement confirmé pour ${request.reference}.`,
    });

    return this.findByIdOrFail(requestId);
  }

  async markPaymentCancelled(requestId: number) {
    const request = await this.findByIdOrFail(requestId);
    const oldStatus = request.status;
    request.paymentStatus = PaymentStatus.PENDING;
    request.status = RequestStatus.PENDING_PAYMENT;
    await this.requestsRepository.save(request);

    if (oldStatus !== RequestStatus.PENDING_PAYMENT) {
      await this.historyRepository.save(
        this.historyRepository.create({
          requestId,
          oldStatus,
          newStatus: RequestStatus.PENDING_PAYMENT,
          changedById: request.userId ?? null,
        }),
      );
    }

    return this.findByIdOrFail(requestId);
  }

  async assignUser(requestId: number, userId: number) {
    const request = await this.findByIdOrFail(requestId);
    request.userId = userId;
    await this.requestsRepository.save(request);
    return this.findByIdOrFail(requestId);
  }

  private generateReference() {
    return `LG-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random()
      .toString(36)
      .slice(2, 8)
      .toUpperCase()}`;
  }

  private sameId(left: number | string, right: number | string) {
    return String(left) === String(right);
  }

  private isFinalStatus(status: RequestStatus) {
    return [RequestStatus.COMPLETED, RequestStatus.REJECTED, RequestStatus.CANCELLED].includes(status);
  }

  private assertAllowedTransition(request: LegalRequest, newStatus: RequestStatus) {
    const transitions: Partial<Record<RequestStatus, RequestStatus[]>> = {
      [RequestStatus.DRAFT]: [RequestStatus.PENDING_PAYMENT, RequestStatus.DOCUMENTS_REQUESTED, RequestStatus.PROCESSING, RequestStatus.CANCELLED],
      [RequestStatus.PENDING_PAYMENT]: [RequestStatus.DOCUMENTS_REQUESTED, RequestStatus.PROCESSING, RequestStatus.CANCELLED],
      [RequestStatus.DOCUMENTS_REQUESTED]: [RequestStatus.DOCUMENTS_RECEIVED, RequestStatus.CANCELLED, RequestStatus.REJECTED],
      [RequestStatus.DOCUMENTS_RECEIVED]: [
        RequestStatus.PROCESSING,
        RequestStatus.DOCUMENTS_REQUESTED,
        RequestStatus.REJECTED,
        RequestStatus.CANCELLED,
      ],
      [RequestStatus.PROCESSING]: [
        RequestStatus.DOCUMENTS_REQUESTED,
        RequestStatus.COMPLETED,
        RequestStatus.REJECTED,
        RequestStatus.CANCELLED,
      ],
    };
    const allowed = transitions[request.status] ?? [];
    if (!allowed.includes(newStatus)) {
      this.logger.warn(`Request status change blocked id=${request.id} reason=invalid_transition from=${request.status} to=${newStatus}`);
      throw new BadRequestException('Transition de statut non autorisée.');
    }

    if (
      [RequestStatus.DOCUMENTS_REQUESTED, RequestStatus.PROCESSING, RequestStatus.COMPLETED].includes(newStatus) &&
      request.paymentStatus !== PaymentStatus.PAID
    ) {
      this.logger.warn(`Request status change blocked id=${request.id} reason=payment_not_paid to=${newStatus}`);
      throw new BadRequestException('Le paiement doit être validé avant le traitement du dossier.');
    }

    if (newStatus === RequestStatus.DOCUMENTS_RECEIVED && !this.allRequestedDocumentsReceived(request)) {
      this.logger.warn(`Request status change blocked id=${request.id} reason=requested_documents_missing`);
      throw new BadRequestException('Tous les documents demandés doivent avoir été envoyés.');
    }

    if (newStatus === RequestStatus.COMPLETED && !this.allRequiredDocumentsValidated(request)) {
      this.logger.warn(`Request status change blocked id=${request.id} reason=required_documents_not_validated`);
      throw new BadRequestException('Le paiement doit être validé et tous les documents obligatoires doivent être validés.');
    }
  }

  private allRequestedDocumentsReceived(request: LegalRequest) {
    const requestedDocuments = (request.documents ?? []).filter((document) => document.requestedByAdmin);
    if (!requestedDocuments.length) {
      return false;
    }
    return requestedDocuments.every((document) => ['sent', 'validated'].includes(document.status));
  }

  private allRequiredDocumentsValidated(request: LegalRequest) {
    const requiredDocuments = (request.service?.requiredDocuments ?? []).filter(
      (document) => document.active !== false && document.isRequired,
    );
    return requiredDocuments.every((requiredDocument) =>
      (request.documents ?? []).some(
        (document) =>
          String(document.serviceRequiredDocumentId) === String(requiredDocument.id) &&
          document.status === 'validated',
      ),
    );
  }

  private async notifyStatusChanged(requestId: number, status: RequestStatus, reason?: string) {
    const request = await this.findByIdOrFail(requestId);
    if (!request.userId) {
      return;
    }

    const messages: Partial<Record<RequestStatus, { title: string; message: string }>> = {
      [RequestStatus.DOCUMENTS_REQUESTED]: {
        title: 'Documents demandés',
        message: 'Des documents complémentaires sont demandés pour votre dossier.',
      },
      [RequestStatus.DOCUMENTS_RECEIVED]: {
        title: 'Documents reçus',
        message: 'Vos documents ont bien été reçus par notre équipe.',
      },
      [RequestStatus.PROCESSING]: {
        title: 'Dossier en cours de traitement',
        message: 'Votre dossier est maintenant en cours de traitement.',
      },
      [RequestStatus.COMPLETED]: {
        title: 'Dossier terminé',
        message: 'Votre dossier est terminé.',
      },
      [RequestStatus.REJECTED]: {
        title: 'Dossier rejeté',
        message: `Votre dossier a été rejeté. Motif : ${reason ?? '-'}`,
      },
      [RequestStatus.CANCELLED]: {
        title: 'Dossier annulé',
        message: `Votre dossier a été annulé. Motif : ${reason ?? '-'}`,
      },
    };
    const notification = messages[status];
    if (!notification) {
      return;
    }

    await this.notificationsService.create({
      userId: request.userId,
      requestId: request.id,
      type: 'request_status_changed',
      title: notification.title,
      message: notification.message,
    });
  }
}
