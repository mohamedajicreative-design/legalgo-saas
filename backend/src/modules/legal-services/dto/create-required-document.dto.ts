import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateRequiredDocumentDto {
  @IsString()
  @MaxLength(191)
  title: string;

  @IsString()
  @MaxLength(80)
  category: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
