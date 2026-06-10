import { Type } from 'class-transformer';
import { IsArray, IsInt, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';

export class RequestAnswerDto {
  @IsString()
  @MaxLength(120)
  fieldName: string;

  @IsOptional()
  @IsString()
  fieldValue?: string;
}

export class UpdateRequestAnswersDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RequestAnswerDto)
  answers: RequestAnswerDto[];

  @IsOptional()
  @IsInt()
  @Min(1)
  currentStep?: number;
}

