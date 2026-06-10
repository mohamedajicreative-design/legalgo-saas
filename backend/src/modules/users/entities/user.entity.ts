import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserRole } from '../../../common/enums/user-role.enum';
import { DomiciliationSubscription } from '../../subscriptions/entities/domiciliation-subscription.entity';
import { LegalRequest } from '../../requests/entities/legal-request.entity';
import { RequestStatusHistory } from '../../requests/entities/request-status-history.entity';
import { UserProfile } from './user-profile.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ type: 'varchar', length: 191, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  phone?: string | null;

  @Exclude()
  @Column({ type: 'varchar', length: 255, select: false })
  password: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.CLIENT })
  role: UserRole;

  @Column({ type: 'boolean', default: true })
  status: boolean;

  @Exclude()
  @Column({ name: 'refresh_token_hash', type: 'varchar', length: 255, nullable: true, select: false })
  refreshTokenHash?: string | null;

  @Exclude()
  @Column({ name: 'password_reset_token_hash', type: 'varchar', length: 255, nullable: true, select: false })
  passwordResetTokenHash?: string | null;

  @Exclude()
  @Column({ name: 'password_reset_expires_at', type: 'timestamp', nullable: true, select: false })
  passwordResetExpiresAt?: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;

  @OneToMany(() => UserProfile, (profile) => profile.user)
  profiles: UserProfile[];

  @OneToMany(() => LegalRequest, (request) => request.user)
  requests: LegalRequest[];

  @OneToMany(() => DomiciliationSubscription, (subscription) => subscription.user)
  subscriptions: DomiciliationSubscription[];

  @OneToMany(() => RequestStatusHistory, (history) => history.changedBy)
  statusChanges: RequestStatusHistory[];
}
