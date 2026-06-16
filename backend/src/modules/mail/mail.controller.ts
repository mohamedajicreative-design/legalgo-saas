import { Controller, Get, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { MailService } from './mail.service';

@Controller('admin')
@Roles(UserRole.ADMIN)
export class MailController {
  constructor(
    private readonly config: ConfigService,
    private readonly mailService: MailService,
  ) {}

  @Get('test-email')
  async sendTestEmail() {
    const to =
      this.config.get<string>('mail.adminTo') ||
      this.config.get<string>('mail.fromEmail') ||
      'owayss.2015@gmail.com';
    await this.mailService.sendTestEmail(to);
    return { success: true };
  }

  @Post('test-email')
  async sendTestEmailPost() {
    return this.sendTestEmail();
  }
}
