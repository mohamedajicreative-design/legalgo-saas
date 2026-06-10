import { IsString, MaxLength } from 'class-validator';

export class RequestDocumentDto {
  @IsString()
  @MaxLength(191)
  title: string;

  @IsString()
  @MaxLength(80)
  type: string;

  @IsString()
  @MaxLength(500)
  message: string;
}
