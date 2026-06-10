import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { FieldType } from '../../../common/enums/field-type.enum';
import { ServiceStep } from './service-step.entity';

@Entity('service_step_fields')
export class ServiceStepField {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'service_step_id', type: 'bigint', unsigned: true })
  serviceStepId: number;

  @Column({ name: 'field_name', type: 'varchar', length: 120 })
  fieldName: string;

  @Column({ name: 'field_label', type: 'varchar', length: 191 })
  fieldLabel: string;

  @Column({ name: 'field_type', type: 'enum', enum: FieldType })
  fieldType: FieldType;

  @Column({ type: 'boolean', default: false })
  required: boolean;

  @Column({ type: 'json', nullable: true })
  options?: Array<string | Record<string, unknown>> | null;

  @Column({ name: 'sort_order', type: 'int', default: 1 })
  sortOrder: number;

  @ManyToOne(() => ServiceStep, (step) => step.fields, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'service_step_id' })
  step: ServiceStep;
}
