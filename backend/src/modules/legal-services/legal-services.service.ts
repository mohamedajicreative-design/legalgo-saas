import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateLegalServiceDto } from './dto/create-legal-service.dto';
import { CreatePackDto } from './dto/create-pack.dto';
import { CreateRequiredDocumentDto } from './dto/create-required-document.dto';
import { CreateServiceStepDto } from './dto/create-service-step.dto';
import { UpdateLegalServiceDto } from './dto/update-legal-service.dto';
import { UpdatePackDto } from './dto/update-pack.dto';
import { UpdateRequiredDocumentDto } from './dto/update-required-document.dto';
import { LegalService } from './entities/legal-service.entity';
import { Pack } from './entities/pack.entity';
import { LegalRequest } from '../requests/entities/legal-request.entity';
import { ServiceCategory } from './entities/service-category.entity';
import { ServiceRequiredDocument } from './entities/service-required-document.entity';
import { ServiceStepField } from './entities/service-step-field.entity';
import { ServiceStep } from './entities/service-step.entity';
import { LegalServicesRepository } from './repositories/legal-services.repository';

@Injectable()
export class LegalServicesService {
  constructor(
    private readonly legalServicesRepository: LegalServicesRepository,
    @InjectRepository(ServiceCategory)
    private readonly categoriesRepository: Repository<ServiceCategory>,
    @InjectRepository(ServiceStep)
    private readonly stepsRepository: Repository<ServiceStep>,
    @InjectRepository(ServiceStepField)
    private readonly fieldsRepository: Repository<ServiceStepField>,
    @InjectRepository(Pack)
    private readonly packsRepository: Repository<Pack>,
    @InjectRepository(ServiceRequiredDocument)
    private readonly requiredDocumentsRepository: Repository<ServiceRequiredDocument>,
    @InjectRepository(LegalRequest)
    private readonly requestsRepository: Repository<LegalRequest>,
  ) {}

  async findPublic(category?: string) {
    const services = await this.legalServicesRepository.findPublic();
    services.forEach((service) => {
      service.packs = (service.packs ?? []).filter((pack) => pack.active !== false);
    });
    if (!category) {
      return services;
    }

    const normalize = (value: string) =>
      value
        .toLowerCase()
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .replace(/[’']/g, '')
        .replace(/[/_-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const normalizedCategory = normalize(category);
    return services.filter((service) => {
      const categoryTitle = normalize(service.category?.title ?? '');
      const categorySlug = normalize(service.category?.slug ?? '');
      return categoryTitle === normalizedCategory || categorySlug === normalizedCategory;
    });
  }

  findCategories() {
    return this.categoriesRepository.find({
      where: { active: true },
      relations: ['services'],
      order: {
        id: 'ASC',
        services: { title: 'ASC' },
      },
    });
  }

  findAllAdmin() {
    return this.legalServicesRepository.findAllAdmin();
  }

  async findBySlugOrFail(slug: string) {
    const service = await this.legalServicesRepository.findBySlug(slug);
    if (!service || !service.active) {
      throw new NotFoundException('Service not found');
    }
    return service;
  }

  async findByIdOrFail(id: number) {
    const service = await this.legalServicesRepository.findById(id);
    if (!service) {
      throw new NotFoundException('Service not found');
    }
    return service;
  }

  async findSteps(serviceId: number) {
    const service = await this.findByIdOrFail(serviceId);
    return [...(service.steps ?? [])].sort((a, b) => a.stepOrder - b.stepOrder);
  }

  async findPacks(serviceId: number) {
    const service = await this.findByIdOrFail(serviceId);
    return (service.packs ?? []).filter((pack) => pack.active !== false);
  }

  async findRequiredDocuments(serviceId: number, admin = false) {
    await this.findByIdOrFail(serviceId);
    return this.requiredDocumentsRepository.find({
      where: admin ? { serviceId } : { serviceId, active: true },
      order: { category: 'ASC', title: 'ASC' },
    });
  }

  async createCategory(dto: CreateCategoryDto) {
    return this.categoriesRepository.save(
      this.categoriesRepository.create({
        title: dto.title,
        slug: dto.slug,
        description: dto.description,
        active: dto.active ?? true,
      }),
    );
  }

  async create(dto: CreateLegalServiceDto) {
    const category = await this.categoriesRepository.findOneBy({ id: dto.categoryId });
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const existing = await this.legalServicesRepository.findBySlug(dto.slug);
    if (existing) {
      throw new ConflictException('Service slug already exists');
    }

    const service = await this.legalServicesRepository.save(
      this.legalServicesRepository.create({
        categoryId: dto.categoryId,
        title: dto.title,
        slug: dto.slug,
        description: dto.description,
        active: dto.active ?? true,
      }),
    );

    if (dto.steps?.length) {
      await Promise.all(dto.steps.map((step) => this.addStep(service.id, step)));
    }
    if (dto.packs?.length) {
      await Promise.all(dto.packs.map((pack) => this.addPack(service.id, pack)));
    }

    return this.findByIdOrFail(service.id);
  }

  async update(id: number, dto: UpdateLegalServiceDto) {
    const service = await this.findByIdOrFail(id);
    Object.assign(service, {
      categoryId: dto.categoryId ?? service.categoryId,
      title: dto.title ?? service.title,
      slug: dto.slug ?? service.slug,
      description: dto.description ?? service.description,
      active: dto.active ?? service.active,
    });
    await this.legalServicesRepository.save(service);
    return this.findByIdOrFail(id);
  }

  async delete(id: number) {
    const service = await this.findByIdOrFail(id);
    const usedRequestsCount = await this.requestsRepository.count({ where: { serviceId: id } });

    if (usedRequestsCount > 0) {
      if (service.active !== false) {
        service.active = false;
        await this.legalServicesRepository.save(service);
      }
      return {
        deleted: false,
        deactivated: true,
        message: 'Ce service est utilisé dans des demandes. Il a été désactivé.',
      };
    }

    await this.legalServicesRepository.delete(id);
    return { deleted: true };
  }

  async addStep(serviceId: number, dto: CreateServiceStepDto) {
    await this.findByIdOrFail(serviceId);
    const step = await this.stepsRepository.save(
      this.stepsRepository.create({
        serviceId,
        title: dto.title,
        stepOrder: dto.stepOrder,
      }),
    );

    if (dto.fields?.length) {
      await this.fieldsRepository.save(
        dto.fields.map((field) =>
          this.fieldsRepository.create({
            serviceStepId: step.id,
            fieldName: field.fieldName,
            fieldLabel: field.fieldLabel,
            fieldType: field.fieldType,
            required: field.required,
            options: field.options,
            sortOrder: field.sortOrder ?? 1,
          }),
        ),
      );
    }

    return this.findByIdOrFail(serviceId);
  }

  async addPack(serviceId: number, dto: CreatePackDto) {
    await this.findByIdOrFail(serviceId);
    return this.packsRepository.save(
      this.packsRepository.create({
        serviceId,
        title: dto.title,
        description: dto.description,
        price: dto.price.toFixed(2),
        delayDays: dto.delayDays,
        benefits: dto.benefits ?? null,
        recommended: dto.recommended ?? false,
        active: dto.active ?? true,
      }),
    );
  }

  async createPack(dto: CreatePackDto) {
    if (!dto.serviceId) {
      throw new BadRequestException('serviceId is required');
    }
    return this.addPack(dto.serviceId, dto);
  }

  async updatePack(id: number, dto: UpdatePackDto) {
    const pack = await this.packsRepository.findOneBy({ id });
    if (!pack) {
      throw new NotFoundException('Pack not found');
    }

    if (dto.serviceId) {
      await this.findByIdOrFail(dto.serviceId);
      pack.serviceId = dto.serviceId;
    }
    if (dto.title !== undefined) pack.title = dto.title;
    if (dto.description !== undefined) pack.description = dto.description;
    if (dto.price !== undefined) pack.price = dto.price.toFixed(2);
    if (dto.delayDays !== undefined) pack.delayDays = dto.delayDays;
    if (dto.benefits !== undefined) pack.benefits = dto.benefits;
    if (dto.recommended !== undefined) pack.recommended = dto.recommended;
    if (dto.active !== undefined) pack.active = dto.active;

    return this.packsRepository.save(pack);
  }

  async deletePack(id: number) {
    const pack = await this.packsRepository.findOneBy({ id });
    if (!pack) {
      throw new NotFoundException('Pack not found');
    }

    const usedRequestsCount = await this.requestsRepository.count({ where: { packId: id } });
    if (usedRequestsCount > 0) {
      if (pack.active !== false) {
        pack.active = false;
        await this.packsRepository.save(pack);
      }
      return {
        deleted: false,
        deactivated: true,
        message: 'Ce pack est utilisé dans des demandes. Il a été désactivé.',
      };
    }

    await this.packsRepository.delete(id);
    return { deleted: true };
  }

  async addRequiredDocument(serviceId: number, dto: CreateRequiredDocumentDto) {
    await this.findByIdOrFail(serviceId);
    return this.requiredDocumentsRepository.save(
      this.requiredDocumentsRepository.create({
        serviceId,
        title: dto.title,
        category: dto.category,
        description: dto.description,
        isRequired: dto.isRequired ?? true,
        active: dto.active ?? true,
      }),
    );
  }

  async updateRequiredDocument(id: number, dto: UpdateRequiredDocumentDto) {
    const document = await this.requiredDocumentsRepository.findOneBy({ id });
    if (!document) {
      throw new NotFoundException('Required document not found');
    }

    if (dto.title !== undefined) document.title = dto.title;
    if (dto.category !== undefined) document.category = dto.category;
    if (dto.description !== undefined) document.description = dto.description;
    if (dto.isRequired !== undefined) document.isRequired = dto.isRequired;
    if (dto.active !== undefined) document.active = dto.active;

    return this.requiredDocumentsRepository.save(document);
  }

  async deleteRequiredDocument(id: number) {
    const result = await this.requiredDocumentsRepository.delete(id);
    if (!result.affected) {
      throw new NotFoundException('Required document not found');
    }
    return { deleted: true };
  }
}
