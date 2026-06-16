import { Controller, Get, Param, ParseIntPipe, Patch } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { NotificationsService } from './notifications.service';

@Controller()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('notifications')
  list(@CurrentUser() user: { id: number }) {
    return this.notificationsService.listForUser(user.id);
  }

  @Patch('notifications/:id/read')
  markRead(@CurrentUser() user: { id: number }, @Param('id', ParseIntPipe) id: number) {
    return this.notificationsService.markRead(user.id, id);
  }

  @Patch('notifications/read-all')
  markAllRead(@CurrentUser() user: { id: number }) {
    return this.notificationsService.markAllRead(user.id);
  }

  @Get('admin/notifications')
  @Roles(UserRole.ADMIN)
  listAdmin() {
    return this.notificationsService.listForAdmin();
  }

  @Patch('admin/notifications/:id/read')
  @Roles(UserRole.ADMIN)
  markAdminRead(@Param('id', ParseIntPipe) id: number) {
    return this.notificationsService.markAdminRead(id);
  }

  @Patch('admin/notifications/read-all')
  @Roles(UserRole.ADMIN)
  markAllAdminRead() {
    return this.notificationsService.markAllAdminRead();
  }
}
