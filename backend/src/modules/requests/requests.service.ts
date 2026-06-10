import { ForbiddenException, Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { PaymentStatus } from '../../common/enums/payment-status.enum';
import { RequestStatus } from '../../common/enums/request-status.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import { LegalServicesService } from '../legal-services/legal-services.service';
import { AdminRequestsQueryDto } from './dto/admin-requests-query.dto';
import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestAnswersDto } from './dto/update-request-answers.dto';
import { LegalRequest } from './entities/legal-request.entity';
import { RequestAnswer } from './entities/request-answer.entity';
import { RequestStatusHistory } from './entities/request-status-history.entity';
import { LegalRequestsRepository } from './repositories/legal-requests.repository';

@Injectable()
export class RequestsService {
  constructor(
    private readonly requestsRepository: LegalRequestsRepository,
    private readonly legalServicesService: LegalServicesService,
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
    if (role !== UserRole.ADMIN && userId && request.userId !== userId) {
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

    return this.changeStatus(request.id, RequestStatus.SUBMITTED, userId);
  }

  async changeStatus(requestId: number, newStatus: RequestStatus, changedById: number) {
    const request = await this.findByIdOrFail(requestId);
    const oldStatus = request.status;
    request.status = newStatus;
    await this.requestsRepository.save(request);

    await this.historyRepository.save(
      this.historyRepository.create({
        requestId,
        oldStatus,
        newStatus,
        changedById,
      }),
    );

    return this.findByIdOrFail(requestId);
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
}
