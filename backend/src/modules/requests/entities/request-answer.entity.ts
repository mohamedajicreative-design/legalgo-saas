import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { LegalRequest } from './legal-request.entity';

@Entity('request_answers')
export class RequestAnswer {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'request_id', type: 'bigint', unsigned: true })
  requestId: number;

  @Column({ name: 'field_name', type: 'varchar', length: 120 })
  fieldName: string;

  @Column({ name: 'field_value', type: 'text', nullable: true })
  fieldValue?: string | null;

  @ManyToOne(() => LegalRequest, (request) => request.answers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id' })
  request: LegalRequest;
}

