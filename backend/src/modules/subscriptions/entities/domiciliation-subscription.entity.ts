import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { SubscriptionStatus } from '../../../common/enums/subscription-status.enum';
import { LegalRequest } from '../../requests/entities/legal-request.entity';
import { User } from '../../users/entities/user.entity';
import { DomiciliationPlan } from './domiciliation-plan.entity';
import { SubscriptionPayment } from './subscription-payment.entity';

@Entity('domiciliation_subscriptions')
export class DomiciliationSubscription {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'user_id', type: 'bigint', unsigned: true })
  userId: number;

  @Column({ name: 'request_id', type: 'bigint', unsigned: true, nullable: true })
  requestId?: number | null;

  @Column({ name: 'plan_id', type: 'bigint', unsigned: true, nullable: true })
  planId?: number | null;

  @Column({ type: 'varchar', length: 120 })
  formula: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  amount?: string | null;

  @Column({ name: 'monthly_price', type: 'decimal', precision: 10, scale: 2 })
  monthlyPrice: string;

  @Column({ name: 'start_date', type: 'date' })
  startDate: string;

  @Column({ name: 'end_date', type: 'date', nullable: true })
  endDate?: string | null;

  @Column({ name: 'renewal_date', type: 'date' })
  renewalDate: string;

  @Column({ name: 'stripe_subscription_id', type: 'varchar', length: 255, nullable: true })
  stripeSubscriptionId?: string | null;

  @Column({ name: 'started_at', type: 'timestamp', nullable: true })
  startedAt?: Date | null;

  @Column({ name: 'expires_at', type: 'date', nullable: true })
  expiresAt?: string | null;

  @Column({ type: 'enum', enum: SubscriptionStatus, default: SubscriptionStatus.ACTIVE })
  status: SubscriptionStatus;

  @Column({ name: 'created_at', type: 'timestamp', nullable: true })
  createdAt?: Date | null;

  @Column({ name: 'updated_at', type: 'timestamp', nullable: true })
  updatedAt?: Date | null;

  @ManyToOne(() => User, (user) => user.subscriptions, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => DomiciliationPlan, (plan) => plan.subscriptions, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'plan_id' })
  plan?: DomiciliationPlan | null;

  @OneToOne(() => LegalRequest, (request) => request.domiciliationSubscription, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'request_id' })
  request?: LegalRequest | null;

  @OneToMany(() => SubscriptionPayment, (payment) => payment.subscription)
  payments: SubscriptionPayment[];
}
