import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CompanyProfile } from './company-profile.entity';

@Entity('company_members')
export class CompanyMember {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'company_profile_id', type: 'bigint', unsigned: true })
  companyProfileId: number;

  @Column({ type: 'varchar', length: 191 })
  fullname: string;

  @Column({ type: 'varchar', length: 120 })
  role: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  percentage: string;

  @ManyToOne(() => CompanyProfile, (profile) => profile.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'company_profile_id' })
  companyProfile: CompanyProfile;
}

