import { Body, Controller, Get, Patch, Put, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { AdminUsersQueryDto } from './dto/admin-users-query.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateAdminProfileDto } from './dto/update-admin-profile.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('users/me')
  me(@CurrentUser() user: { id: number }) {
    return this.usersService.findByIdOrFail(user.id);
  }

  @Patch('users/me')
  updateMe(@CurrentUser() user: { id: number }, @Body() dto: UpdateUserDto) {
    return this.usersService.updateUser(user.id, dto);
  }

  @Patch('users/me/profile')
  updateProfile(@CurrentUser() user: { id: number }, @Body() dto: UpdateProfileDto) {
    return this.usersService.upsertProfile(user.id, dto);
  }

  @Get('users')
  @Roles(UserRole.ADMIN)
  listUsers() {
    return this.usersService.findAll();
  }

  @Get('admin/users')
  @Roles(UserRole.ADMIN)
  listAdminUsers(@Query() query: AdminUsersQueryDto) {
    return this.usersService.findAdmin(query);
  }

  @Put('admin/profile')
  @Roles(UserRole.ADMIN)
  updateAdminProfile(@CurrentUser() user: { id: number }, @Body() dto: UpdateAdminProfileDto) {
    return this.usersService.updateAdminProfile(user.id, dto);
  }
}
