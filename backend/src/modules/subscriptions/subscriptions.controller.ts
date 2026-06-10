import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { UpdateSubscriptionStatusDto } from './dto/update-subscription-status.dto';
import { SubscriptionsService } from './subscriptions.service';

@Controller()
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get('subscriptions')
  mine(@CurrentUser() user: { id: number }) {
    return this.subscriptionsService.listMine(user.id);
  }

  @Get('subscriptions/me')
  mineAlias(@CurrentUser() user: { id: number }) {
    return this.subscriptionsService.listMine(user.id);
  }

  @Get('admin/subscriptions')
  @Roles(UserRole.ADMIN)
  all(@Query() query: { plan?: string; status?: string }) {
    return this.subscriptionsService.listAll(query);
  }

  @Get('admin/subscriptions/:id')
  @Roles(UserRole.ADMIN)
  details(@Param('id', ParseIntPipe) id: number) {
    return this.subscriptionsService.findByIdOrFail(id);
  }

  @Post('admin/subscriptions')
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateSubscriptionDto) {
    return this.subscriptionsService.create(dto);
  }

  @Patch('admin/subscriptions/:id/status')
  @Roles(UserRole.ADMIN)
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateSubscriptionStatusDto) {
    return this.subscriptionsService.updateStatus(id, dto);
  }

  @Post('subscriptions/:id/renew')
  renew(@CurrentUser() user: { id: number }, @Param('id', ParseIntPipe) id: number) {
    return this.subscriptionsService.renew(id, user.id);
  }

  @Post('admin/subscriptions/:id/reminder')
  @Roles(UserRole.ADMIN)
  sendReminder(@Param('id', ParseIntPipe) id: number) {
    return this.subscriptionsService.sendReminder(id);
  }
}
