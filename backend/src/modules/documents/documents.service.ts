import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createReadStream, existsSync, unlinkSync } from 'fs';
import { join, resolve } from 'path';
import { Repository } from 'typeorm';
import { DocumentStatus } from '../../common/enums/document-status.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import { MailService } from '../mail/mail.service';
import { ServiceRequiredDocument } from '../legal-services/entities/service-required-document.entity';
import { RequestsService } from '../requests/requests.service';
import { CreateDocumentDto } from './dto/create-document.dto';
import { RequestDocumentDto } from './dto/request-document.dto';
import { UpdateDocumentStatusDto } from './dto/update-document-status.dto';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { Document } from './entities/document.entity';

@Injectable()
export class DocumentsService {
  private readonly allowedExtensions = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx']);
  private readonly allowedMimeTypes = new Set([
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ]);

  constructor(
    private readonly config: ConfigService,
    private readonly requestsService: RequestsService,
    private readonly mailService: MailService,
    @InjectRepository(Document)
    private readonly documentsRepository: Repository<Document>,
    @InjectRepository(ServiceRequiredDocument)
    private readonly requiredDocumentsRepository: Repository<ServiceRequiredDocument>,
  ) {}

  async upload(
    requestId: number,
    user: { id: number; role: string },
    dto: CreateDocumentDto,
    file: Express.Multer.File,
  ) {
    return this.saveUploadedDocument(requestId, user, dto, file);
  }

  async uploadGlobal(user: { id: number; role: string }, dto: UploadDocumentDto, file: Express.Multer.File) {
    return this.saveUploadedDocument(dto.requestId, user, dto, file);
  }

  async listForRequest(requestId: number, user: { id: number; role: string }) {
    const request = await this.assertRequestAccess(requestId, user);
    const [requiredDocuments, documents] = await Promise.all([
      this.requiredDocumentsRepository.find({
        where: { serviceId: request.serviceId, active: true },
        order: { category: 'ASC', title: 'ASC' },
      }),
      this.documentsRepository.find({
        where: { requestId },
        relations: ['requiredDocument'],
        order: { createdAt: 'DESC' },
      }),
    ]);

    return {
      requiredDocuments,
      documents,
    };
  }

  async download(documentId: number, user: { id: number; role: string }) {
    const document = await this.findDocumentOrFail(documentId);
    await this.assertRequestAccess(document.requestId, user);
    if (!document.file) {
      throw new BadRequestException('Document file is not available yet');
    }

    const filePath = this.resolveUploadPath(document.file);
    if (!existsSync(filePath)) {
      throw new NotFoundException('Document file not found');
    }

    return {
      stream: createReadStream(filePath),
      filename: document.originalName || document.file,
      mimeType: document.mimeType || 'application/octet-stream',
    };
  }

  async requestDocument(requestId: number, dto: RequestDocumentDto) {
    const request = await this.requestsService.findByIdOrFail(requestId);
    const document = await this.documentsRepository.save(
      this.documentsRepository.create({
        requestId,
        title: dto.title,
        type: dto.type,
        status: DocumentStatus.PENDING,
        requestedMessage: dto.message,
      }),
    );
    if (request.user?.email) {
      await this.mailService.sendDocumentRequested(request.user.email, {
        reference: request.reference,
        title: document.title,
        message: dto.message,
      });
    }
    return document;
  }

  async updateStatus(documentId: number, dto: UpdateDocumentStatusDto) {
    const document = await this.findDocumentOrFail(documentId);
    const request = await this.requestsService.findByIdOrFail(document.requestId);
    document.status = dto.status;
    document.rejectionReason = dto.status === DocumentStatus.REJECTED ? dto.rejectionReason ?? null : null;
    const saved = await this.documentsRepository.save(document);

    if (request.user?.email) {
      await this.mailService.sendDocumentStatusChanged(request.user.email, {
        reference: request.reference,
        title: saved.title,
        status: saved.status,
        rejectionReason: saved.rejectionReason,
      });
    }

    return saved;
  }

  async remove(documentId: number) {
    const document = await this.findDocumentOrFail(documentId);
    if (document.file) {
      const filePath = this.resolveUploadPath(document.file);
      if (existsSync(filePath)) {
        unlinkSync(filePath);
      }
    }
    await this.documentsRepository.delete(document.id);
    return { deleted: true };
  }

  private async saveUploadedDocument(
    requestId: number,
    user: { id: number; role: string },
    dto: CreateDocumentDto | UploadDocumentDto,
    file: Express.Multer.File,
  ) {
    const request = await this.assertRequestAccess(requestId, user);
    this.validateUploadedFile(file);
    const requiredDocument = await this.resolveRequiredDocument(dto.requiredDocumentId, request.serviceId);
    const isAdmin = user.role === UserRole.ADMIN;
    const status = isAdmin ? DocumentStatus.OFFICIAL_AVAILABLE : DocumentStatus.SENT;
    const document = await this.documentsRepository.save(
      this.documentsRepository.create({
        requestId,
        title: requiredDocument?.title ?? dto.title,
        type: requiredDocument?.category ?? dto.type,
        file: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        status,
        uploadedById: user.id,
        serviceRequiredDocumentId: requiredDocument?.id ?? null,
      }),
    );
    if (isAdmin && request.user?.email) {
      await this.mailService.sendDocumentStatusChanged(request.user.email, {
        reference: request.reference,
        title: document.title,
        status: DocumentStatus.OFFICIAL_AVAILABLE,
      });
    } else if (!isAdmin) {
      await this.mailService.sendAdminDocumentUploaded(this.adminNotificationRecipient(), {
        reference: request.reference,
        title: document.title,
        customerEmail: request.user?.email ?? request.customerEmail ?? '',
      });
    }
    return document;
  }

  private async assertRequestAccess(requestId: number, user: { id: number; role: string }) {
    const request = await this.requestsService.findByIdOrFail(
      requestId,
      user.role === UserRole.ADMIN ? undefined : user.id,
      user.role,
    );
    if (user.role !== UserRole.ADMIN && request.userId !== user.id) {
      throw new ForbiddenException('Access denied');
    }
    return request;
  }

  private async findDocumentOrFail(documentId: number) {
    const document = await this.documentsRepository.findOne({ where: { id: documentId } });
    if (!document) {
      throw new NotFoundException('Document not found');
    }
    return document;
  }

  private validateUploadedFile(file: Express.Multer.File) {
    const extension = file.originalname.slice(file.originalname.lastIndexOf('.')).toLowerCase();
    if (!this.allowedExtensions.has(extension) || !this.allowedMimeTypes.has(file.mimetype)) {
      throw new BadRequestException('Unsupported document type');
    }
  }

  private async resolveRequiredDocument(requiredDocumentId: number | undefined, serviceId: number) {
    if (!requiredDocumentId) {
      return null;
    }

    const requiredDocument = await this.requiredDocumentsRepository.findOne({
      where: { id: requiredDocumentId, serviceId, active: true },
    });
    if (!requiredDocument) {
      throw new BadRequestException('Required document does not belong to selected service');
    }
    return requiredDocument;
  }

  private resolveUploadPath(filename: string) {
    const uploadDir = resolve(this.config.get<string>('uploads.dir') ?? 'uploads');
    const filePath = resolve(join(uploadDir, filename));
    if (!filePath.startsWith(uploadDir)) {
      throw new ForbiddenException('Invalid document path');
    }
    return filePath;
  }

  private adminNotificationRecipient() {
    return (
      this.config.get<string>('mail.adminTo') ||
      this.config.get<string>('mail.fromEmail') ||
      'admin@legalgo.test'
    );
  }
}
