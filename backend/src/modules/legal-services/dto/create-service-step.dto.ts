import { Type } from 'class-transformer';
import { IsArray, IsInt, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { CreateServiceFieldDto } from './create-service-field.dto';

export class CreateServiceStepDto {
  @IsString()
  @MaxLength(191)
  title: string;

  @IsInt()
  @Min(1)
  stepOrder: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateServiceFieldDto)
  fields?: CreateServiceFieldDto[];
}

