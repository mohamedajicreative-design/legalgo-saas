import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RequestStatus } from '../../common/enums/request-status.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import { AdminRequestsQueryDto } from './dto/admin-requests-query.dto';
import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestAnswersDto } from './dto/update-request-answers.dto';
import { UpdateRequestStatusDto } from './dto/update-request-status.dto';
import { RequestsService } from './requests.service';

@Controller()
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Post('requests')
  create(@CurrentUser() user: { id: number }, @Body() dto: CreateRequestDto) {
    return this.requestsService.create(user.id, dto);
  }

  @Get('requests')
  mine(@CurrentUser() user: { id: number }) {
    return this.requestsService.listMine(user.id);
  }

  @Get('requests/:id')
  get(@CurrentUser() user: { id: number; role: string }, @Param('id', ParseIntPipe) id: number) {
    return this.requestsService.findByIdOrFail(id, user.id, user.role);
  }

  @Patch('requests/:id/answers')
  saveAnswers(
    @CurrentUser() user: { id: number },
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRequestAnswersDto,
  ) {
    return this.requestsService.saveAnswers(id, user.id, dto);
  }

  @Post('requests/:id/submit')
  submit(@CurrentUser() user: { id: number }, @Param('id', ParseIntPipe) id: number) {
    return this.requestsService.submit(id, user.id);
  }

  @Get('admin/requests')
  @Roles(UserRole.ADMIN)
  listAll(@Query() query: AdminRequestsQueryDto) {
    return this.requestsService.listAdmin(query);
  }

  @Patch('admin/requests/:id/status')
  @Roles(UserRole.ADMIN)
  updateStatus(
    @CurrentUser() user: { id: number },
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRequestStatusDto,
  ) {
    return this.requestsService.changeStatus(id, dto.status as RequestStatus, user.id, dto.reason);
  }
}
