import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createReadStream, existsSync, unlinkSync } from 'fs';
import { join, resolve } from 'path';
import { In, Repository } from 'typeorm';
import { DocumentStatus } from '../../common/enums/document-status.enum';
import { RequestStatus } from '../../common/enums/request-status.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import { MailService } from '../mail/mail.service';
import { ServiceRequiredDocument } from '../legal-services/entities/service-required-document.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { RequestsService } from '../requests/requests.service';
import { CreateDocumentDto } from './dto/create-document.dto';
import { RequestDocumentDto } from './dto/request-document.dto';
import { UpdateDocumentStatusDto } from './dto/update-document-status.dto';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { Document } from './entities/document.entity';

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);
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
    private readonly notificationsService: NotificationsService,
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
    this.logger.debug(`Document request create requestId=${requestId} title=${dto.title} type=${dto.type}`);
    const document = await this.documentsRepository.save(
      this.documentsRepository.create({
        requestId,
        title: dto.title.trim(),
        type: dto.type.trim(),
        status: DocumentStatus.PENDING,
        requestedMessage: dto.message.trim(),
        requestedByAdmin: true,
        requestedAt: new Date(),
        rejectionReason: null,
        file: null,
        originalName: null,
      }),
    );
    if (request.userId) {
      await this.notificationsService.create({
        userId: request.userId,
        requestId: request.id,
        type: 'document_requested',
        title: 'Nouveau document demandé',
        message: `L’administration vous demande le document : ${document.title}. Message : ${document.requestedMessage}`,
      });
    }
    if (request.user?.email) {
      try {
        await this.mailService.sendDocumentRequested(request.user.email, {
          reference: request.reference,
          title: document.title,
          message: dto.message,
        });
      } catch (error) {
        this.logger.error(`Document request email failed requestId=${requestId} documentId=${document.id}`, error);
      }
    }
    return document;
  }

  async updateStatus(documentId: number, dto: UpdateDocumentStatusDto) {
    const document = await this.findDocumentOrFail(documentId);
    const request = await this.requestsService.findByIdOrFail(document.requestId);
    const oldStatus = document.status;
    this.logger.debug(
      `Document status update requested id=${documentId} requested=${dto.status} before=${oldStatus} found=true`,
    );
    if (dto.status === DocumentStatus.REJECTED && !dto.rejectionReason?.trim()) {
      throw new BadRequestException('Le motif du rejet est obligatoire.');
    }
    document.status = dto.status;
    const rejectionReason = dto.rejectionReason?.trim();
    document.rejectionReason = dto.status === DocumentStatus.REJECTED ? rejectionReason ?? null : null;
    const saved = await this.documentsRepository.save(document);
    this.logger.debug(`Document status updated id=${documentId} before=${oldStatus} after=${saved.status}`);

    if (request.userId && [DocumentStatus.VALIDATED, DocumentStatus.REJECTED].includes(saved.status)) {
      await this.notificationsService.create({
        userId: request.userId,
        requestId: request.id,
        type: saved.status === DocumentStatus.VALIDATED ? 'document_validated' : 'document_rejected',
        title: saved.status === DocumentStatus.VALIDATED ? 'Document validé' : 'Document rejeté',
        message:
          saved.status === DocumentStatus.VALIDATED
            ? `Votre document "${saved.title}" a été validé.`
            : `Votre document "${saved.title}" a été rejeté. Motif : ${saved.rejectionReason}`,
      });
    }

    if (request.user?.email) {
      try {
        await this.mailService.sendDocumentStatusChanged(request.user.email, {
          reference: request.reference,
          title: saved.title,
          status: saved.status,
          rejectionReason: saved.rejectionReason,
        });
      } catch (error) {
        this.logger.error(`Document status email failed requestId=${request.id} documentId=${saved.id}`, error);
      }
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
    this.assertRequestCanAcceptUploads(request.status);
    this.validateUploadedFile(file);
    const requiredDocument = await this.resolveRequiredDocument(dto.requiredDocumentId, request.serviceId);
    const isAdmin = user.role === UserRole.ADMIN;
    const status = isAdmin ? DocumentStatus.OFFICIAL_AVAILABLE : DocumentStatus.SENT;
    const existingRequestedDocument =
      !isAdmin && !requiredDocument
        ? await this.documentsRepository.findOne({
            where: {
              requestId,
              title: dto.title,
              type: dto.type,
              status: In([DocumentStatus.PENDING, DocumentStatus.REJECTED]),
              requestedByAdmin: true,
            },
            order: { createdAt: 'DESC' },
          })
        : null;
    if (existingRequestedDocument) {
      existingRequestedDocument.file = file.filename;
      existingRequestedDocument.originalName = file.originalname;
      existingRequestedDocument.mimeType = file.mimetype;
      existingRequestedDocument.sizeBytes = file.size;
      existingRequestedDocument.status = DocumentStatus.SENT;
      existingRequestedDocument.uploadedById = user.id;
      existingRequestedDocument.rejectionReason = null;
      const saved = await this.documentsRepository.save(existingRequestedDocument);
      await this.notificationsService.createForAdmin({
        requestId: request.id,
        type: 'document_uploaded',
        title: 'Document renvoyé par le client',
        message: `Le client a renvoyé le document : ${saved.title} pour le dossier ${request.reference}.`,
      });
      try {
        await this.mailService.sendAdminDocumentUploaded(this.adminNotificationRecipient(), {
          reference: request.reference,
          title: saved.title,
          customerEmail: request.user?.email ?? request.customerEmail ?? '',
        });
      } catch (error) {
        this.logger.error(`Admin document upload email failed requestId=${request.id} documentId=${saved.id}`, error);
      }
      return saved;
    }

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
      try {
        await this.mailService.sendDocumentStatusChanged(request.user.email, {
          reference: request.reference,
          title: document.title,
          status: DocumentStatus.OFFICIAL_AVAILABLE,
        });
      } catch (error) {
        this.logger.error(`Official document email failed requestId=${request.id} documentId=${document.id}`, error);
      }
    } else if (!isAdmin) {
      await this.notificationsService.createForAdmin({
        requestId: request.id,
        type: 'document_uploaded',
        title: 'Document envoyé par le client',
        message: `Le client a envoyé le document : ${document.title} pour le dossier ${request.reference}.`,
      });
      try {
        await this.mailService.sendAdminDocumentUploaded(this.adminNotificationRecipient(), {
          reference: request.reference,
          title: document.title,
          customerEmail: request.user?.email ?? request.customerEmail ?? '',
        });
      } catch (error) {
        this.logger.error(`Admin document upload email failed requestId=${request.id} documentId=${document.id}`, error);
      }
    }
    return document;
  }

  private async assertRequestAccess(requestId: number, user: { id: number; role: string }) {
    const request = await this.requestsService.findByIdOrFail(
      requestId,
      user.role === UserRole.ADMIN ? undefined : user.id,
      user.role,
    );
    if (user.role !== UserRole.ADMIN && Number(request.userId) !== Number(user.id)) {
      throw new ForbiddenException('Access denied');
    }
    return request;
  }

  private assertRequestCanAcceptUploads(status: RequestStatus) {
    if ([RequestStatus.COMPLETED, RequestStatus.REJECTED, RequestStatus.CANCELLED].includes(status)) {
      throw new BadRequestException('Ce dossier est clôturé. Vous ne pouvez plus modifier les documents.');
    }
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
      'owayss.2015@gmail.com'
    );
  }
}
