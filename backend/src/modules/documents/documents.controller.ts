import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseFilePipe,
  ParseIntPipe,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { CreateDocumentDto } from './dto/create-document.dto';
import { RequestDocumentDto } from './dto/request-document.dto';
import { UpdateDocumentStatusDto } from './dto/update-document-status.dto';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { DocumentsService } from './documents.service';

@Controller()
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('requests/:requestId/documents')
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @CurrentUser() user: { id: number; role: string },
    @Param('requestId', ParseIntPipe) requestId: number,
    @Body() dto: CreateDocumentDto,
    @UploadedFile(new ParseFilePipe({ fileIsRequired: true })) file: Express.Multer.File,
  ) {
    return this.documentsService.upload(requestId, user, dto, file);
  }

  @Post('documents/upload')
  @UseInterceptors(FileInterceptor('file'))
  uploadGlobal(
    @CurrentUser() user: { id: number; role: string },
    @Body() dto: UploadDocumentDto,
    @UploadedFile(new ParseFilePipe({ fileIsRequired: true })) file: Express.Multer.File,
  ) {
    return this.documentsService.uploadGlobal(user, dto, file);
  }

  @Get('requests/:requestId/documents')
  list(
    @CurrentUser() user: { id: number; role: string },
    @Param('requestId', ParseIntPipe) requestId: number,
  ) {
    return this.documentsService.listForRequest(requestId, user);
  }

  @Get('documents/:id/download')
  async download(
    @CurrentUser() user: { id: number; role: string },
    @Param('id', ParseIntPipe) id: number,
    @Res() response: Response,
  ) {
    const download = await this.documentsService.download(id, user);
    response.setHeader('Content-Type', download.mimeType);
    response.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(download.filename)}"`);
    download.stream.pipe(response);
  }

  @Patch('admin/documents/:id/status')
  @Roles(UserRole.ADMIN)
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDocumentStatusDto) {
    return this.documentsService.updateStatus(id, dto);
  }

  @Post('admin/requests/:requestId/documents/request')
  @Roles(UserRole.ADMIN)
  requestDocument(@Param('requestId', ParseIntPipe) requestId: number, @Body() dto: RequestDocumentDto) {
    return this.documentsService.requestDocument(requestId, dto);
  }

  @Delete('admin/documents/:id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.documentsService.remove(id);
  }
}
