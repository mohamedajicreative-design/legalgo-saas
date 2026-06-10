import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { LegalRequest } from '../../requests/entities/legal-request.entity';
import { LegalService } from './legal-service.entity';

@Entity('packs')
export class Pack {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'service_id', type: 'bigint', unsigned: true })
  serviceId: number;

  @Column({ type: 'varchar', length: 191 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description?: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: string;

  @Column({ name: 'delay_days', type: 'int' })
  delayDays: number;

  @Column({ type: 'json', nullable: true })
  benefits?: string[] | null;

  @Column({ name: 'recommended', type: 'boolean', default: false })
  recommended: boolean;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @ManyToOne(() => LegalService, (service) => service.packs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'service_id' })
  service: LegalService;

  @OneToMany(() => LegalRequest, (request) => request.pack)
  requests: LegalRequest[];
}
