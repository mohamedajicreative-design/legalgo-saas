import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { UserProfile } from './user-profile.entity';

@Entity('individual_profiles')
export class IndividualProfile {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'user_profile_id', type: 'bigint', unsigned: true, unique: true })
  userProfileId: number;

  @Column({ type: 'varchar', length: 20, nullable: true })
  civility?: string | null;

  @Column({ type: 'varchar', length: 120 })
  firstname: string;

  @Column({ type: 'varchar', length: 120 })
  lastname: string;

  @OneToOne(() => UserProfile, (profile) => profile.individualProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_profile_id' })
  userProfile: UserProfile;
}

