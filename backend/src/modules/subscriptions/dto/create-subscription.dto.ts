import { IsDateString, IsInt, IsNumber, IsOptional, IsPositive, IsString, Min } from 'class-validator';

export class CreateSubscriptionDto {
  @IsInt()
  @Min(1)
  userId: number;

  @IsInt()
  @Min(1)
  requestId: number;

  @IsString()
  formula: string;

  @IsNumber()
  @IsPositive()
  monthlyPrice: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  amount?: number;

  @IsDateString()
  startDate: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsDateString()
  renewalDate: string;
}
