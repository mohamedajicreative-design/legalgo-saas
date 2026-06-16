import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LegalService } from './entities/legal-service.entity';
import { Pack } from './entities/pack.entity';
import { LegalRequest } from '../requests/entities/legal-request.entity';
import { ServiceCategory } from './entities/service-category.entity';
import { ServiceRequiredDocument } from './entities/service-required-document.entity';
import { ServiceStepField } from './entities/service-step-field.entity';
import { ServiceStep } from './entities/service-step.entity';
import { LegalServicesController } from './legal-services.controller';
import { LegalServicesService } from './legal-services.service';
import { LegalServicesRepository } from './repositories/legal-services.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ServiceCategory,
      LegalService,
      ServiceStep,
      ServiceStepField,
      Pack,
      ServiceRequiredDocument,
      LegalRequest,
    ]),
  ],
  controllers: [LegalServicesController],
  providers: [LegalServicesService, LegalServicesRepository],
  exports: [LegalServicesService, LegalServicesRepository, TypeOrmModule],
})
export class LegalServicesModule {}
