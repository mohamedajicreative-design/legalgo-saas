import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { ProfileType } from '../../../common/enums/profile-type.enum';

class CompanyMemberDto {
  @IsString()
  fullname: string;

  @IsString()
  role: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  percentage: number;
}

export class UpdateProfileDto {
  @IsEnum(ProfileType)
  profileType: ProfileType;

  @IsOptional()
  @IsString()
  civility?: string;

  @IsOptional()
  @IsString()
  firstname?: string;

  @IsOptional()
  @IsString()
  lastname?: string;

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
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CompanyMemberDto)
  members?: CompanyMemberDto[];
}

