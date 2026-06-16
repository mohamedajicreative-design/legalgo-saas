import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { RequestStatus } from '../../../common/enums/request-status.enum';
import { User } from '../../users/entities/user.entity';
import { LegalRequest } from './legal-request.entity';

@Entity('request_status_history')
export class RequestStatusHistory {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'request_id', type: 'bigint', unsigned: true })
  requestId: number;

  @Column({ name: 'old_status', type: 'enum', enum: RequestStatus, nullable: true })
  oldStatus?: RequestStatus | null;

  @Column({ name: 'new_status', type: 'enum', enum: RequestStatus })
  newStatus: RequestStatus;

  @Column({ name: 'changed_by', type: 'bigint', unsigned: true, nullable: true })
  changedById?: number | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  reason?: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @ManyToOne(() => LegalRequest, (request) => request.statusHistory, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id' })
  request: LegalRequest;

  @ManyToOne(() => User, (user) => user.statusChanges, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'changed_by' })
  changedBy?: User | null;
}

