import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { Repository } from 'typeorm';
import { ProfileType } from '../../common/enums/profile-type.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import { AdminUsersQueryDto } from './dto/admin-users-query.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CompanyMember } from './entities/company-member.entity';
import { CompanyProfile } from './entities/company-profile.entity';
import { IndividualProfile } from './entities/individual-profile.entity';
import { UserProfile } from './entities/user-profile.entity';
import { User } from './entities/user.entity';
import { UsersRepository } from './repositories/users.repository';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly config: ConfigService,
    @InjectRepository(UserProfile)
    private readonly profilesRepository: Repository<UserProfile>,
    @InjectRepository(IndividualProfile)
    private readonly individualRepository: Repository<IndividualProfile>,
    @InjectRepository(CompanyProfile)
    private readonly companyRepository: Repository<CompanyProfile>,
    @InjectRepository(CompanyMember)
    private readonly membersRepository: Repository<CompanyMember>,
  ) {}

  async createClient(email: string, password: string, phone?: string) {
    const exists = await this.usersRepository.findByEmail(email);
    if (exists) {
      throw new ConflictException('Email already exists');
    }

    const user = this.usersRepository.create({
      email,
      password,
      phone,
      role: UserRole.CLIENT,
      status: true,
    });

    return this.usersRepository.save(user);
  }

  async findOrCreateClient(email: string, password: string, phone?: string | null) {
    const existing = await this.usersRepository.findByEmail(email);
    if (existing) {
      if (phone && !existing.phone) {
        existing.phone = phone;
        return this.usersRepository.save(existing);
      }
      return existing;
    }

    return this.createClient(email, password, phone ?? undefined);
  }

  async findOrCreateClientFromStepper(dto: {
    email: string;
    phone?: string | null;
    profileType: ProfileType;
    passwordHash?: string;
    civility?: string | null;
    firstname?: string | null;
    lastname?: string | null;
    companyName?: string | null;
    legalForm?: string | null;
    siren?: string | null;
    vatNumber?: string | null;
    address?: string | null;
    contactFullname?: string | null;
    members?: Array<{ fullname: string; role: string; percentage: number }>;
  }) {
    const email = dto.email.trim().toLowerCase();
    let created = false;
    let user = await this.usersRepository.findByEmail(email);

    if (!user) {
      created = true;
      user = await this.usersRepository.save(
        this.usersRepository.create({
          email,
          phone: dto.phone,
          password:
            dto.passwordHash ??
            (await bcrypt.hash(
              cryptoRandomPassword(),
              this.config.get<number>('security.bcryptRounds') ?? 12,
            )),
          role: UserRole.CLIENT,
          status: true,
        }),
      );
    } else if (dto.phone && user.phone !== dto.phone) {
      user.phone = dto.phone;
      user = await this.usersRepository.save(user);
    }

    await this.upsertProfile(user.id, {
      profileType: dto.profileType,
      civility: dto.civility ?? undefined,
      firstname: dto.firstname ?? dto.contactFullname ?? '',
      lastname: dto.lastname ?? '',
      companyName: dto.companyName ?? undefined,
      legalForm: dto.legalForm ?? undefined,
      siren: dto.siren ?? undefined,
      vatNumber: dto.vatNumber ?? undefined,
      address: dto.address ?? undefined,
      members: dto.members ?? [],
    });

    return { user: await this.findByIdOrFail(user.id), created };
  }

  findAll() {
    return this.usersRepository.findAll();
  }

  findAdmin(query: AdminUsersQueryDto) {
    return this.usersRepository.findAdmin(query);
  }

  async findByIdOrFail(id: number) {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async updateUser(id: number, dto: UpdateUserDto) {
    const user = await this.findByIdOrFail(id);
    const email = dto.email?.trim().toLowerCase();

    if (email && email !== user.email) {
      const existing = await this.usersRepository.findByEmail(email);
      if (existing && Number(existing.id) !== Number(user.id)) {
        throw new ConflictException('Email already exists');
      }
      user.email = email;
    }

    if (dto.phone !== undefined) {
      const phone = typeof dto.phone === 'string' ? dto.phone.trim() : dto.phone;
      user.phone = phone || null;
    }

    return this.usersRepository.save(user);
  }

  async updatePassword(userId: number, password: string) {
    const user = await this.usersRepository.findByIdWithRefreshToken(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.password = await bcrypt.hash(password, this.config.get<number>('security.bcryptRounds') ?? 12);
    user.passwordResetTokenHash = null;
    user.passwordResetExpiresAt = null;
    user.refreshTokenHash = null;
    return this.usersRepository.save(user);
  }

  async updatePasswordReset(userId: number, tokenHash: string | null, expiresAt: Date | null) {
    const user = await this.usersRepository.findByIdWithRefreshToken(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.passwordResetTokenHash = tokenHash;
    user.passwordResetExpiresAt = expiresAt;
    return this.usersRepository.save(user);
  }

  findByPasswordResetTokenHash(tokenHash: string) {
    return this.usersRepository.findByPasswordResetTokenHash(tokenHash);
  }

  async updateAdminProfile(
    userId: number,
    dto: { firstname?: string; lastname?: string; email?: string; phone?: string; password?: string },
  ) {
    const user = await this.updateUser(userId, { email: dto.email, phone: dto.phone });

    if (dto.password) {
      await this.updatePassword(user.id, dto.password);
    }

    if (dto.firstname !== undefined || dto.lastname !== undefined) {
      await this.upsertProfile(user.id, {
        profileType: ProfileType.INDIVIDUAL,
        firstname: dto.firstname ?? '',
        lastname: dto.lastname ?? '',
      });
    }

    return this.findByIdOrFail(user.id);
  }

  async upsertProfile(userId: number, dto: UpdateProfileDto) {
    await this.findByIdOrFail(userId);
    await this.deleteOtherProfileTypes(userId, dto.profileType);

    const profile =
      (await this.profilesRepository.findOne({
        where: { userId, profileType: dto.profileType },
        relations: ['individualProfile', 'companyProfile', 'companyProfile.members'],
      })) ??
      (await this.profilesRepository.save(
        this.profilesRepository.create({
          userId,
          profileType: dto.profileType,
        }),
      ));

    if (dto.profileType === ProfileType.INDIVIDUAL) {
      const individual =
        profile.individualProfile ??
        this.individualRepository.create({
          userProfileId: profile.id,
          firstname: '',
          lastname: '',
        });

      individual.civility = dto.civility ?? individual.civility ?? null;
      individual.firstname = dto.firstname ?? individual.firstname ?? '';
      individual.lastname = dto.lastname ?? individual.lastname ?? '';
      await this.individualRepository.save(individual);
    }

    if (dto.profileType === ProfileType.COMPANY) {
      const company =
        profile.companyProfile ??
        this.companyRepository.create({
          userProfileId: profile.id,
          companyName: '',
        });

      company.companyName = dto.companyName ?? company.companyName ?? '';
      company.legalForm = dto.legalForm ?? company.legalForm ?? null;
      company.siren = dto.siren ?? company.siren ?? null;
      company.vatNumber = dto.vatNumber ?? company.vatNumber ?? null;
      company.address = dto.address ?? company.address ?? null;
      const savedCompany = await this.companyRepository.save(company);

      await this.membersRepository.delete({ companyProfileId: savedCompany.id });
      if (dto.members?.length) {
        await this.membersRepository.save(
          dto.members.map((member) =>
            this.membersRepository.create({
              companyProfileId: savedCompany.id,
              fullname: member.fullname,
              role: member.role,
              percentage: member.percentage.toFixed(2),
            }),
          ),
        );
      }
    }

    return this.findByIdOrFail(userId);
  }

  private async deleteOtherProfileTypes(userId: number, profileType: ProfileType) {
    const profiles = await this.profilesRepository.find({
      where: { userId },
      relations: ['individualProfile', 'companyProfile', 'companyProfile.members'],
    });
    const profilesToDelete = profiles.filter((profile) => profile.profileType !== profileType);

    for (const profile of profilesToDelete) {
      if (profile.companyProfile?.members?.length) {
        await this.membersRepository.remove(profile.companyProfile.members);
      }
      if (profile.companyProfile) {
        await this.companyRepository.remove(profile.companyProfile);
      }
      if (profile.individualProfile) {
        await this.individualRepository.remove(profile.individualProfile);
      }
      await this.profilesRepository.remove(profile);
    }
  }

  async updateRefreshTokenHash(userId: number, refreshTokenHash: string | null) {
    const user = await this.usersRepository.findByIdWithRefreshToken(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.refreshTokenHash = refreshTokenHash;
    return this.usersRepository.save(user);
  }
}

function cryptoRandomPassword() {
  return randomBytes(32).toString('base64url');
}
