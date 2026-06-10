import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { PaymentStatus } from '../../../common/enums/payment-status.enum';
import { LegalRequest } from '../../requests/entities/legal-request.entity';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'request_id', type: 'bigint', unsigned: true, nullable: true })
  requestId?: number | null;

  @Column({ name: 'stripe_session_id', type: 'varchar', length: 255, unique: true, nullable: true })
  stripeSessionId?: string | null;

  @Column({ name: 'stripe_payment_intent_id', type: 'varchar', length: 255, nullable: true })
  stripePaymentIntentId?: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: string;

  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  status: PaymentStatus;

  @Column({ name: 'payment_date', type: 'timestamp', nullable: true })
  paymentDate?: Date | null;

  @ManyToOne(() => LegalRequest, (request) => request.payments, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'request_id' })
  request?: LegalRequest | null;
}
