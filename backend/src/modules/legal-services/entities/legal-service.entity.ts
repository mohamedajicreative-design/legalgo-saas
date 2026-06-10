import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Pack } from './pack.entity';
import { ServiceCategory } from './service-category.entity';
import { ServiceRequiredDocument } from './service-required-document.entity';
import { ServiceStep } from './service-step.entity';

@Entity('services')
export class LegalService {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'category_id', type: 'bigint', unsigned: true })
  categoryId: number;

  @Column({ type: 'varchar', length: 191 })
  title: string;

  @Column({ type: 'varchar', length: 191, unique: true })
  slug: string;

  @Column({ type: 'text', nullable: true })
  description?: string | null;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;

  @ManyToOne(() => ServiceCategory, (category) => category.services, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'category_id' })
  category: ServiceCategory;

  @OneToMany(() => ServiceStep, (step) => step.service, { cascade: true })
  steps: ServiceStep[];

  @OneToMany(() => Pack, (pack) => pack.service, { cascade: true })
  packs: Pack[];

  @OneToMany(() => ServiceRequiredDocument, (document) => document.service, { cascade: true })
  requiredDocuments: ServiceRequiredDocument[];
}
