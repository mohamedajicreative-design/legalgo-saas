import { Type } from 'class-transformer';
import {
  IsArray,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { ProfileType } from '../../../common/enums/profile-type.enum';

class CheckoutCompanyMemberDto {
  @IsString()
  fullname: string;

  @IsString()
  role: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  percentage: number;
}

class CheckoutCustomerDto {
  @IsEnum(ProfileType)
  profileType: ProfileType;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  firstname?: string;

  @IsOptional()
  @IsString()
  lastname?: string;

  @IsOptional()
  @IsString()
  civility?: string;

  @IsOptional()
  @IsString()
  companyName?: string;

  @IsOptional()
  @IsString()
  legalForm?: string;

  @IsOptional()
  @IsString()
  siren?: string;

  @IsOptional()
  @IsString()
  vatNumber?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  contactFullname?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CheckoutCompanyMemberDto)
  members?: CheckoutCompanyMemberDto[];
}

class CheckoutContextDto {
  @IsOptional()
  @IsString()
  route?: string;

  @IsOptional()
  @IsString()
  step?: string;

  @IsOptional()
  @IsString()
  source?: string;
}

class CheckoutDomiciliationSubscriptionDto {
  @IsIn(['monthly', 'annual', 'biannual'])
  key: 'monthly' | 'annual' | 'biannual';

  @IsString()
  formula: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  amountHt: number;

  @IsIn(['month', 'year', 'two_years'])
  billingCycle: 'month' | 'year' | 'two_years';
}

export class CreateDynamicCheckoutDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  serviceId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  service_id?: number;

  @IsOptional()
  @IsString()
  serviceSlug?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  packId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pack_id?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => CheckoutCustomerDto)
  customer?: CheckoutCustomerDto;

  @IsOptional()
  @IsEmail()
  customerEmail?: string;

  @IsOptional()
  @IsEmail()
  customer_email?: string;

  @IsOptional()
  @IsString()
  customerPhone?: string;

  @IsOptional()
  @IsString()
  customer_phone?: string;

  @IsObject()
  answers: Record<string, unknown>;

  @IsOptional()
  @IsUrl({ require_tld: false })
  successUrl?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  cancelUrl?: string;

  @IsOptional()
  @IsString()
  contextRoute?: string;

  @IsOptional()
  @IsString()
  context_route?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => CheckoutContextDto)
  context?: CheckoutContextDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => CheckoutDomiciliationSubscriptionDto)
  domiciliationSubscription?: CheckoutDomiciliationSubscriptionDto;
}
