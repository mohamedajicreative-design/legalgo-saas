import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from '../payments/entities/payment.entity';
import { LegalRequest } from '../requests/entities/legal-request.entity';
import { DomiciliationSubscription } from '../subscriptions/entities/domiciliation-subscription.entity';
import { User } from '../users/entities/user.entity';
import { StatsController } from './stats.controller';
import { StatsService } from './stats.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, LegalRequest, Payment, DomiciliationSubscription])],
  controllers: [StatsController],
  providers: [StatsService],
})
export class StatsModule {}
