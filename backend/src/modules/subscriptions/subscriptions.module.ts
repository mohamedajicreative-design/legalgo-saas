import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailModule } from '../mail/mail.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { DomiciliationPlan } from './entities/domiciliation-plan.entity';
import { DomiciliationSubscription } from './entities/domiciliation-subscription.entity';
import { SubscriptionPayment } from './entities/subscription-payment.entity';
import { SubscriptionsController } from './subscriptions.controller';
import { SubscriptionsService } from './subscriptions.service';

@Module({
  imports: [TypeOrmModule.forFeature([DomiciliationPlan, DomiciliationSubscription, SubscriptionPayment]), MailModule, NotificationsModule],
  controllers: [SubscriptionsController],
  providers: [SubscriptionsService],
  exports: [SubscriptionsService, TypeOrmModule],
})
export class SubscriptionsModule {}
