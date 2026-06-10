import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ProfileType } from '../../../common/enums/profile-type.enum';
import { CompanyProfile } from './company-profile.entity';
import { IndividualProfile } from './individual-profile.entity';
import { User } from './user.entity';

@Entity('user_profiles')
export class UserProfile {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'user_id', type: 'bigint', unsigned: true })
  userId: number;

  @Column({ name: 'profile_type', type: 'enum', enum: ProfileType })
  profileType: ProfileType;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.profiles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToOne(() => IndividualProfile, (profile) => profile.userProfile)
  individualProfile?: IndividualProfile;

  @OneToOne(() => CompanyProfile, (profile) => profile.userProfile)
  companyProfile?: CompanyProfile;
}

