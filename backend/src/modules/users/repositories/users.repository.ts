import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminUsersQueryDto } from '../dto/admin-users-query.dto';
import { User } from '../entities/user.entity';

@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) {}

  create(data: Partial<User>) {
    return this.repository.create(data);
  }

  save(user: User) {
    return this.repository.save(user);
  }

  findAll() {
    return this.repository.find({
      relations: ['profiles', 'profiles.individualProfile', 'profiles.companyProfile', 'requests', 'requests.service', 'requests.pack'],
      order: { createdAt: 'DESC' },
    });
  }

  async findAdmin(query: AdminUsersQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const role = query.role ?? 'client';
    const builder = this.repository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.profiles', 'profile')
      .leftJoinAndSelect('profile.individualProfile', 'individualProfile')
      .leftJoinAndSelect('profile.companyProfile', 'companyProfile')
      .leftJoinAndSelect('user.requests', 'requests')
      .leftJoinAndSelect('requests.service', 'requestService')
      .leftJoinAndSelect('requests.pack', 'requestPack')
      .loadRelationCountAndMap('user.requestsCount', 'user.requests')
      .where('user.role = :role', { role });

    if (query.search?.trim()) {
      const search = `%${query.search.trim().toLowerCase()}%`;
      builder.andWhere(
        `(
          LOWER(user.email) LIKE :search
          OR LOWER(COALESCE(user.phone, '')) LIKE :search
          OR LOWER(COALESCE(individualProfile.firstname, '')) LIKE :search
          OR LOWER(COALESCE(individualProfile.lastname, '')) LIKE :search
          OR LOWER(COALESCE(companyProfile.companyName, '')) LIKE :search
        )`,
        { search },
      );
    }

    if (query.status) {
      builder.andWhere('user.status = :status', { status: query.status === 'active' });
    }

    if (query.profileType) {
      builder.andWhere('profile.profileType = :profileType', { profileType: query.profileType });
    }

    const [items, total] = await builder
      .orderBy('user.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  findById(id: number) {
    return this.repository.findOne({
      where: { id },
      relations: ['profiles', 'profiles.individualProfile', 'profiles.companyProfile', 'profiles.companyProfile.members'],
    });
  }

  findByEmail(email: string) {
    return this.repository.findOne({ where: { email } });
  }

  findByEmailWithPassword(email: string) {
    return this.repository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .addSelect('user.refreshTokenHash')
      .where('user.email = :email', { email })
      .getOne();
  }

  findByPasswordResetTokenHash(tokenHash: string) {
    return this.repository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .addSelect('user.passwordResetTokenHash')
      .addSelect('user.passwordResetExpiresAt')
      .where('user.password_reset_token_hash = :tokenHash', { tokenHash })
      .getOne();
  }

  findByIdWithRefreshToken(id: number) {
    return this.repository
      .createQueryBuilder('user')
      .addSelect('user.refreshTokenHash')
      .where('user.id = :id', { id })
      .getOne();
  }
}
