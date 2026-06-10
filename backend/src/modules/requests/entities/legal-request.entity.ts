import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PaymentStatus } from '../../../common/enums/payment-status.enum';
import { RequestStatus } from '../../../common/enums/request-status.enum';
import { Document } from '../../documents/entities/document.entity';
import { LegalService } from '../../legal-services/entities/legal-service.entity';
import { Pack } from '../../legal-services/entities/pack.entity';
import { Payment } from '../../payments/entities/payment.entity';
import { DomiciliationSubscription } from '../../subscriptions/entities/domiciliation-subscription.entity';
import { User } from '../../users/entities/user.entity';
import { RequestAnswer } from './request-answer.entity';
import { RequestStatusHistory } from './request-status-history.entity';

@Entity('requests')
export class LegalRequest {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ type: 'varchar', length: 40, unique: true })
  reference: string;

  @Column({ name: 'user_id', type: 'bigint', unsigned: true })
  userId: number;

  @Column({ name: 'service_id', type: 'bigint', unsigned: true })
  serviceId: number;

  @Column({ name: 'pack_id', type: 'bigint', unsigned: true })
  packId: number;

  @Column({ type: 'enum', enum: RequestStatus, default: RequestStatus.DRAFT })
  status: RequestStatus;

  @Column({ name: 'payment_status', type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  paymentStatus: PaymentStatus;

  @Column({ name: 'current_step', type: 'int', default: 1 })
  currentStep: number;

  @Column({ name: 'total_price', type: 'decimal', precision: 10, scale: 2 })
  totalPrice: string;

  @Column({ name: 'customer_email', type: 'varchar', length: 191, nullable: true })
  customerEmail?: string | null;

  @Column({ name: 'customer_phone', type: 'varchar', length: 30, nullable: true })
  customerPhone?: string | null;

  @Column({ name: 'customer_firstname', type: 'varchar', length: 120, nullable: true })
  customerFirstname?: string | null;

  @Column({ name: 'customer_lastname', type: 'varchar', length: 120, nullable: true })
  customerLastname?: string | null;

  @Column({ name: 'context_route', type: 'varchar', length: 255, nullable: true })
  contextRoute?: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;

  @ManyToOne(() => User, (user) => user.requests, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => LegalService, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'service_id' })
  service: LegalService;

  @ManyToOne(() => Pack, (pack) => pack.requests, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'pack_id' })
  pack: Pack;

  @OneToMany(() => RequestAnswer, (answer) => answer.request, { cascade: true })
  answers: RequestAnswer[];

  @OneToMany(() => RequestStatusHistory, (history) => history.request)
  statusHistory: RequestStatusHistory[];

  @OneToMany(() => Payment, (payment) => payment.request)
  payments: Payment[];

  @OneToOne(() => DomiciliationSubscription, (subscription) => subscription.request)
  domiciliationSubscription?: DomiciliationSubscription;

  @OneToMany(() => Document, (document) => document.request)
  documents: Document[];
}
