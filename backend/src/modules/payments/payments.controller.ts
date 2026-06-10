import { Body, Controller, Get, Headers, Param, ParseIntPipe, Post, Query, Req } from '@nestjs/common';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { AdminPaymentsQueryDto } from './dto/admin-payments-query.dto';
import { CreateDynamicCheckoutDto } from './dto/create-dynamic-checkout.dto';
import { PaymentsService } from './payments.service';

@Controller()
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('payments/requests/:requestId/checkout')
  createCheckout(@CurrentUser() user: { id: number }, @Param('requestId', ParseIntPipe) requestId: number) {
    return this.paymentsService.createCheckoutSession(requestId, user.id);
  }

  @Public()
  @Post('payments/checkout')
  createDynamicCheckout(@Body() dto: CreateDynamicCheckoutDto) {
    return this.paymentsService.createDynamicCheckout(dto);
  }

  @Public()
  @Post('payments/stripe/session/:sessionId/confirm')
  confirmStripeSession(@Param('sessionId') sessionId: string) {
    return this.paymentsService.confirmCheckoutSessionById(sessionId);
  }

  @Get('payments')
  mine(@CurrentUser() user: { id: number }) {
    return this.paymentsService.listMine(user.id);
  }

  @Get('admin/payments')
  @Roles(UserRole.ADMIN)
  all(@Query() query: AdminPaymentsQueryDto) {
    return this.paymentsService.listAll(query);
  }

  @Public()
  @Post('payments/stripe/webhook')
  webhook(@Req() request: Request & { rawBody: Buffer }, @Headers('stripe-signature') signature: string) {
    return this.paymentsService.handleWebhook(request.rawBody, signature);
  }
}
