import { PartialType } from '@nestjs/mapped-types';
import { CreateLegalServiceDto } from './create-legal-service.dto';

export class UpdateLegalServiceDto extends PartialType(CreateLegalServiceDto) {}

