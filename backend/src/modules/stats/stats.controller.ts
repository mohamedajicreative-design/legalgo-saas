import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { StatsService } from './stats.service';

@Controller('admin/stats')
@Roles(UserRole.ADMIN)
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get()
  dashboard() {
    return this.statsService.dashboard();
  }

  @Get('dashboard')
  dashboardDetails(@Query('period') period?: string) {
    return this.statsService.dashboardDetails(period);
  }
}
