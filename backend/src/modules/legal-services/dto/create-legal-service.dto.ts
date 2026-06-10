import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { CreatePackDto } from './create-pack.dto';
import { CreateServiceStepDto } from './create-service-step.dto';

export class CreateLegalServiceDto {
  @IsInt()
  @Min(1)
  categoryId: number;

  @IsString()
  @MaxLength(191)
  title: string;

  @IsString()
  @MaxLength(191)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  slug: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateServiceStepDto)
  steps?: CreateServiceStepDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePackDto)
  packs?: CreatePackDto[];
}

