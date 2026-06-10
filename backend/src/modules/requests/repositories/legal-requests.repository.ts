import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminRequestsQueryDto } from '../dto/admin-requests-query.dto';
import { LegalRequest } from '../entities/legal-request.entity';

@Injectable()
export class LegalRequestsRepository {
  constructor(
    @InjectRepository(LegalRequest)
    private readonly repository: Repository<LegalRequest>,
  ) {}

  create(data: Partial<LegalRequest>) {
    return this.repository.create(data);
  }

  save(request: LegalRequest) {
    return this.repository.save(request);
  }

  findAll() {
    return this.repository.find({
      relations: [
        'user',
        'service',
        'service.requiredDocuments',
        'pack',
        'answers',
        'payments',
        'documents',
        'documents.requiredDocument',
        'domiciliationSubscription',
        'domiciliationSubscription.plan',
        'domiciliationSubscription.payments',
      ],
      order: { createdAt: 'DESC' },
    });
  }

  async findAdmin(query: AdminRequestsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const builder = this.repository
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.user', 'user')
      .leftJoinAndSelect('user.profiles', 'profile')
      .leftJoinAndSelect('profile.individualProfile', 'individualProfile')
      .leftJoinAndSelect('profile.companyProfile', 'companyProfile')
      .leftJoinAndSelect('request.service', 'service')
      .leftJoinAndSelect('service.requiredDocuments', 'requiredDocuments')
      .leftJoinAndSelect('request.pack', 'pack')
      .leftJoinAndSelect('request.answers', 'answers')
      .leftJoinAndSelect('request.payments', 'payments')
      .leftJoinAndSelect('request.documents', 'documents')
      .leftJoinAndSelect('documents.requiredDocument', 'documentRequiredDocument')
      .leftJoinAndSelect('request.domiciliationSubscription', 'domiciliationSubscription')
      .leftJoinAndSelect('domiciliationSubscription.plan', 'domiciliationPlan')
      .leftJoinAndSelect('domiciliationSubscription.payments', 'subscriptionPayments')
      .leftJoinAndSelect('request.statusHistory', 'statusHistory');

    if (query.search?.trim()) {
      const search = `%${query.search.trim().toLowerCase()}%`;
      builder.andWhere(
        `(
          LOWER(request.reference) LIKE :search
          OR LOWER(COALESCE(request.customerEmail, '')) LIKE :search
          OR LOWER(COALESCE(request.customerFirstname, '')) LIKE :search
          OR LOWER(COALESCE(request.customerLastname, '')) LIKE :search
          OR LOWER(COALESCE(user.email, '')) LIKE :search
          OR LOWER(COALESCE(individualProfile.firstname, '')) LIKE :search
          OR LOWER(COALESCE(individualProfile.lastname, '')) LIKE :search
          OR LOWER(COALESCE(companyProfile.companyName, '')) LIKE :search
        )`,
        { search },
      );
    }

    if (query.serviceId) {
      builder.andWhere('request.serviceId = :serviceId', { serviceId: query.serviceId });
    }

    if (query.status) {
      builder.andWhere('request.status = :status', { status: query.status });
    }

    if (query.paymentStatus) {
      builder.andWhere('request.paymentStatus = :paymentStatus', { paymentStatus: query.paymentStatus });
    }

    const [items, total] = await builder
      .orderBy('request.createdAt', 'DESC')
      .addOrderBy('statusHistory.createdAt', 'DESC')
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

  findByUser(userId: number) {
    return this.repository.find({
      where: { userId },
      relations: [
        'service',
        'service.requiredDocuments',
        'pack',
        'answers',
        'payments',
        'documents',
        'documents.requiredDocument',
        'domiciliationSubscription',
        'domiciliationSubscription.plan',
        'domiciliationSubscription.payments',
      ],
      order: { createdAt: 'DESC' },
    });
  }

  findById(id: number) {
    return this.repository.findOne({
      where: { id },
      relations: [
        'user',
        'service',
        'service.requiredDocuments',
        'service.steps',
        'service.steps.fields',
        'pack',
        'answers',
        'payments',
        'documents',
        'documents.requiredDocument',
        'domiciliationSubscription',
        'domiciliationSubscription.plan',
        'domiciliationSubscription.payments',
        'statusHistory',
      ],
    });
  }
}
