import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { DocumentStatus } from '../../../common/enums/document-status.enum';
import { LegalRequest } from '../../requests/entities/legal-request.entity';
import { ServiceRequiredDocument } from '../../legal-services/entities/service-required-document.entity';
import { User } from '../../users/entities/user.entity';

@Entity('documents')
export class Document {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'request_id', type: 'bigint', unsigned: true })
  requestId: number;

  @Column({ type: 'varchar', length: 191 })
  title: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  file?: string | null;

  @Column({ name: 'original_name', type: 'varchar', length: 255, nullable: true })
  originalName?: string | null;

  @Column({ name: 'mime_type', type: 'varchar', length: 120, nullable: true })
  mimeType?: string | null;

  @Column({ name: 'size_bytes', type: 'int', unsigned: true, nullable: true })
  sizeBytes?: number | null;

  @Column({ type: 'varchar', length: 80 })
  type: string;

  @Column({ type: 'enum', enum: DocumentStatus, default: DocumentStatus.SENT })
  status: DocumentStatus;

  @Column({ name: 'rejection_reason', type: 'varchar', length: 500, nullable: true })
  rejectionReason?: string | null;

  @Column({ name: 'requested_message', type: 'varchar', length: 500, nullable: true })
  requestedMessage?: string | null;

  @Column({ name: 'requested_by_admin', type: 'boolean', default: false })
  requestedByAdmin: boolean;

  @Column({ name: 'requested_at', type: 'timestamp', nullable: true })
  requestedAt?: Date | null;

  @Column({ name: 'uploaded_by_id', type: 'bigint', unsigned: true, nullable: true })
  uploadedById?: number | null;

  @Column({ name: 'service_required_document_id', type: 'bigint', unsigned: true, nullable: true })
  serviceRequiredDocumentId?: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;

  @ManyToOne(() => LegalRequest, (request) => request.documents, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id' })
  request: LegalRequest;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'uploaded_by_id' })
  uploadedBy?: User | null;

  @ManyToOne(() => ServiceRequiredDocument, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'service_required_document_id' })
  requiredDocument?: ServiceRequiredDocument | null;
}
