import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LegalService } from '../entities/legal-service.entity';

@Injectable()
export class LegalServicesRepository {
  constructor(
    @InjectRepository(LegalService)
    private readonly repository: Repository<LegalService>,
  ) {}

  create(data: Partial<LegalService>) {
    return this.repository.create(data);
  }

  save(service: LegalService) {
    return this.repository.save(service);
  }

  delete(id: number) {
    return this.repository.delete(id);
  }

  findPublic() {
    return this.repository.find({
      where: { active: true, category: { active: true } },
      relations: ['category', 'packs', 'steps', 'steps.fields', 'requiredDocuments'],
      order: {
        category: { id: 'ASC' },
        title: 'ASC',
        steps: { stepOrder: 'ASC', fields: { sortOrder: 'ASC' } },
      },
    });
  }

  findAllAdmin() {
    return this.repository.find({
      relations: ['category', 'packs', 'steps', 'steps.fields', 'requiredDocuments'],
      order: {
        title: 'ASC',
        steps: { stepOrder: 'ASC', fields: { sortOrder: 'ASC' } },
      },
    });
  }

  findBySlug(slug: string) {
    return this.repository.findOne({
      where: { slug },
      relations: ['category', 'packs', 'steps', 'steps.fields', 'requiredDocuments'],
      order: {
        steps: { stepOrder: 'ASC', fields: { sortOrder: 'ASC' } },
      },
    });
  }

  findById(id: number) {
    return this.repository.findOne({
      where: { id },
      relations: ['category', 'packs', 'steps', 'steps.fields', 'requiredDocuments'],
    });
  }
}
