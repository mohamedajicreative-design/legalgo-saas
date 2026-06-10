import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { LegalService } from './legal-service.entity';
import { ServiceStepField } from './service-step-field.entity';

@Entity('service_steps')
export class ServiceStep {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'service_id', type: 'bigint', unsigned: true })
  serviceId: number;

  @Column({ type: 'varchar', length: 191 })
  title: string;

  @Column({ name: 'step_order', type: 'int' })
  stepOrder: number;

  @ManyToOne(() => LegalService, (service) => service.steps, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'service_id' })
  service: LegalService;

  @OneToMany(() => ServiceStepField, (field) => field.step, { cascade: true })
  fields: ServiceStepField[];
}

