import { IsString, Length } from 'class-validator';

export class SearchCompaniesDto {
  @IsString()
  @Length(2, 120)
  q: string;
}
