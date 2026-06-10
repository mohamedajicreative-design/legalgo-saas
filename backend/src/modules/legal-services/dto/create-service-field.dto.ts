import { IsArray, IsBoolean, IsEnum, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { FieldType } from '../../../common/enums/field-type.enum';

export class CreateServiceFieldDto {
  @IsString()
  @MaxLength(120)
  fieldName: string;

  @IsString()
  @MaxLength(191)
  fieldLabel: string;

  @IsEnum(FieldType)
  fieldType: FieldType;

  @IsBoolean()
  required: boolean;

  @IsOptional()
  @IsArray()
  options?: Array<string | Record<string, unknown>>;

  @IsOptional()
  @IsInt()
  @Min(1)
  sortOrder?: number;
}
