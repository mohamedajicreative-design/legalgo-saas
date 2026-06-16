import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LegalServicesModule } from '../legal-services/legal-services.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { LegalRequest } from './entities/legal-request.entity';
import { RequestAnswer } from './entities/request-answer.entity';
import { RequestStatusHistory } from './entities/request-status-history.entity';
import { LegalRequestsRepository } from './repositories/legal-requests.repository';
import { RequestsController } from './requests.controller';
import { RequestsService } from './requests.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([LegalRequest, RequestAnswer, RequestStatusHistory]),
    forwardRef(() => LegalServicesModule),
    NotificationsModule,
  ],
  controllers: [RequestsController],
  providers: [RequestsService, LegalRequestsRepository],
  exports: [RequestsService, LegalRequestsRepository, TypeOrmModule],
})
export class RequestsModule {}
