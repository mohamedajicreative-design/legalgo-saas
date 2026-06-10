import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateLegalServiceDto } from './dto/create-legal-service.dto';
import { CreatePackDto } from './dto/create-pack.dto';
import { CreateRequiredDocumentDto } from './dto/create-required-document.dto';
import { CreateServiceStepDto } from './dto/create-service-step.dto';
import { UpdateLegalServiceDto } from './dto/update-legal-service.dto';
import { UpdatePackDto } from './dto/update-pack.dto';
import { UpdateRequiredDocumentDto } from './dto/update-required-document.dto';
import { LegalServicesService } from './legal-services.service';

@Controller()
export class LegalServicesController {
  constructor(private readonly legalServicesService: LegalServicesService) {}

  @Public()
  @Get('legal-services')
  listPublic() {
    return this.legalServicesService.findPublic();
  }

  @Public()
  @Get('service-categories')
  listCategories() {
    return this.legalServicesService.findCategories();
  }

  @Public()
  @Get('services')
  listServices(@Query('category') category?: string) {
    return this.legalServicesService.findPublic(category);
  }

  @Public()
  @Get('services/:id/steps')
  getSteps(@Param('id', ParseIntPipe) id: number) {
    return this.legalServicesService.findSteps(id);
  }

  @Public()
  @Get('services/:id/packs')
  getPacks(@Param('id', ParseIntPipe) id: number) {
    return this.legalServicesService.findPacks(id);
  }

  @Public()
  @Get('services/:id/required-documents')
  getRequiredDocuments(@Param('id', ParseIntPipe) id: number) {
    return this.legalServicesService.findRequiredDocuments(id);
  }

  @Public()
  @Get(['legal-services/:slug', 'services/:slug'])
  getPublic(@Param('slug') slug: string) {
    return this.legalServicesService.findBySlugOrFail(slug);
  }

  @Get('admin/legal-services')
  @Roles(UserRole.ADMIN)
  listAdmin() {
    return this.legalServicesService.findAllAdmin();
  }

  @Post('admin/service-categories')
  @Roles(UserRole.ADMIN)
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.legalServicesService.createCategory(dto);
  }

  @Post('admin/legal-services')
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateLegalServiceDto) {
    return this.legalServicesService.create(dto);
  }

  @Post('admin/services')
  @Roles(UserRole.ADMIN)
  createService(@Body() dto: CreateLegalServiceDto) {
    return this.legalServicesService.create(dto);
  }

  @Patch('admin/legal-services/:id')
  @Roles(UserRole.ADMIN)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateLegalServiceDto) {
    return this.legalServicesService.update(id, dto);
  }

  @Put('admin/services/:id')
  @Roles(UserRole.ADMIN)
  updateService(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateLegalServiceDto) {
    return this.legalServicesService.update(id, dto);
  }

  @Delete('admin/services/:id')
  @Roles(UserRole.ADMIN)
  deleteService(@Param('id', ParseIntPipe) id: number) {
    return this.legalServicesService.delete(id);
  }

  @Get('admin/services/:id/required-documents')
  @Roles(UserRole.ADMIN)
  getAdminRequiredDocuments(@Param('id', ParseIntPipe) id: number) {
    return this.legalServicesService.findRequiredDocuments(id, true);
  }

  @Post('admin/services/:id/required-documents')
  @Roles(UserRole.ADMIN)
  addRequiredDocument(@Param('id', ParseIntPipe) id: number, @Body() dto: CreateRequiredDocumentDto) {
    return this.legalServicesService.addRequiredDocument(id, dto);
  }

  @Put('admin/required-documents/:id')
  @Roles(UserRole.ADMIN)
  updateRequiredDocument(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRequiredDocumentDto) {
    return this.legalServicesService.updateRequiredDocument(id, dto);
  }

  @Delete('admin/required-documents/:id')
  @Roles(UserRole.ADMIN)
  deleteRequiredDocument(@Param('id', ParseIntPipe) id: number) {
    return this.legalServicesService.deleteRequiredDocument(id);
  }

  @Post('admin/legal-services/:id/steps')
  @Roles(UserRole.ADMIN)
  addStep(@Param('id', ParseIntPipe) id: number, @Body() dto: CreateServiceStepDto) {
    return this.legalServicesService.addStep(id, dto);
  }

  @Post('admin/legal-services/:id/packs')
  @Roles(UserRole.ADMIN)
  addPack(@Param('id', ParseIntPipe) id: number, @Body() dto: CreatePackDto) {
    return this.legalServicesService.addPack(id, dto);
  }

  @Post('admin/packs')
  @Roles(UserRole.ADMIN)
  createPack(@Body() dto: CreatePackDto) {
    return this.legalServicesService.createPack(dto);
  }

  @Put('admin/packs/:id')
  @Roles(UserRole.ADMIN)
  updatePack(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePackDto) {
    return this.legalServicesService.updatePack(id, dto);
  }

  @Delete('admin/packs/:id')
  @Roles(UserRole.ADMIN)
  deletePack(@Param('id', ParseIntPipe) id: number) {
    return this.legalServicesService.deletePack(id);
  }
}
