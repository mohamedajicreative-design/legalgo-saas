import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateDocumentDto {
  @IsString()
  @MaxLength(191)
  title: string;

  @IsString()
  @MaxLength(80)
  type: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  requiredDocumentId?: number;
}
