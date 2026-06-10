import { Column, Entity, JoinColumn, OneToMany, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CompanyMember } from './company-member.entity';
import { UserProfile } from './user-profile.entity';

@Entity('company_profiles')
export class CompanyProfile {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'user_profile_id', type: 'bigint', unsigned: true, unique: true })
  userProfileId: number;

  @Column({ name: 'company_name', type: 'varchar', length: 191 })
  companyName: string;

  @Column({ name: 'legal_form', type: 'varchar', length: 80, nullable: true })
  legalForm?: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  siren?: string | null;

  @Column({ name: 'vat_number', type: 'varchar', length: 40, nullable: true })
  vatNumber?: string | null;

  @Column({ type: 'text', nullable: true })
  address?: string | null;

  @OneToOne(() => UserProfile, (profile) => profile.companyProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_profile_id' })
  userProfile: UserProfile;

  @OneToMany(() => CompanyMember, (member) => member.companyProfile, { cascade: true })
  members: CompanyMember[];
}

