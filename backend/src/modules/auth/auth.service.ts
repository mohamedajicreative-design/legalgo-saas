import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { RegisterDto } from './dto/register.dto';
import { UsersRepository } from '../users/repositories/users.repository';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { MailService } from '../mail/mail.service';
import { User } from '../users/entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly usersRepository: UsersRepository,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly mailService: MailService,
  ) {}

  async register(dto: RegisterDto) {
    const password = await bcrypt.hash(dto.password, this.config.get<number>('security.bcryptRounds') ?? 12);
    const user = await this.usersService.createClient(dto.email, password, dto.phone);
    const tokens = await this.issueTokens(user);
    await this.usersService.updateRefreshTokenHash(user.id, await bcrypt.hash(tokens.refreshToken, 12));
    await this.mailService.sendAccountCreated(user.email);

    return { user: this.publicUser(user), ...tokens };
  }

  async login(dto: LoginDto) {
    const user = await this.usersRepository.findByEmailWithPassword(dto.email);
    if (!user || !user.status) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const validPassword = await bcrypt.compare(dto.password, user.password);
    if (!validPassword) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.issueTokens(user);
    await this.usersService.updateRefreshTokenHash(user.id, await bcrypt.hash(tokens.refreshToken, 12));

    return { user: this.publicUser(user), ...tokens };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = await this.jwtService.verifyAsync<{ sub: number }>(refreshToken, {
        secret: this.config.get<string>('jwt.refreshSecret'),
      });

      const user = await this.usersRepository.findByIdWithRefreshToken(payload.sub);
      if (!user?.refreshTokenHash) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const isValid = await bcrypt.compare(refreshToken, user.refreshTokenHash);
      if (!isValid) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const tokens = await this.issueTokens(user);
      await this.usersService.updateRefreshTokenHash(user.id, await bcrypt.hash(tokens.refreshToken, 12));
      return { user: this.publicUser(user), ...tokens };
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: number) {
    await this.usersService.updateRefreshTokenHash(userId, null);
    return { loggedOut: true };
  }

  async forgotPassword(email: string) {
    const user = await this.usersRepository.findByEmail(email);
    if (!user || !user.status) {
      return { sent: true };
    }

    const { token, tokenHash, expiresAt } = this.createPasswordResetToken();
    await this.usersService.updatePasswordReset(user.id, tokenHash, expiresAt);
    await this.mailService.sendPasswordReset(user.email, {
      resetUrl: `${this.config.get<string>('app.frontendUrl')}/reset-password?token=${token}`,
      expiresAt,
    });

    return { sent: true };
  }

  async resetPassword(token: string, password: string) {
    const tokenHash = this.hashToken(token);
    const user = await this.usersService.findByPasswordResetTokenHash(tokenHash);
    if (!user?.passwordResetExpiresAt || user.passwordResetExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Password reset link is invalid or expired');
    }

    await this.usersService.updatePassword(user.id, password);
    await this.mailService.sendAccountCreated(user.email);
    return { reset: true };
  }

  private async issueTokens(user: User) {
    const payload = { sub: user.id, email: user.email, role: user.role };
    const accessOptions: JwtSignOptions = {
      secret: this.config.get<string>('jwt.accessSecret'),
      expiresIn: this.config.get<string>('jwt.accessExpiresIn') as JwtSignOptions['expiresIn'],
    };
    const refreshOptions: JwtSignOptions = {
      secret: this.config.get<string>('jwt.refreshSecret'),
      expiresIn: this.config.get<string>('jwt.refreshExpiresIn') as JwtSignOptions['expiresIn'],
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, accessOptions),
      this.jwtService.signAsync(payload, refreshOptions),
    ]);

    return { accessToken, refreshToken };
  }

  createPasswordResetToken() {
    const token = randomBytes(32).toString('base64url');
    const tokenHash = this.hashToken(token);
    const minutes = this.config.get<number>('security.passwordResetExpiresMinutes') ?? 60;
    const expiresAt = new Date(Date.now() + minutes * 60 * 1000);
    return { token, tokenHash, expiresAt };
  }

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private publicUser(user: User) {
    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
    };
  }
}
