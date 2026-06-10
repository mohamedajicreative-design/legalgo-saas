import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class UploadDocumentDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  requestId: number;

  @IsString()
  @MaxLength(191)
  title: string;

  @IsString()
  @MaxLength(80)
  type: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  message?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  requiredDocumentId?: number;
}
