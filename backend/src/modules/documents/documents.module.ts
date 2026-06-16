import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { TypeOrmModule } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { extname, resolve } from 'path';
import { MailModule } from '../mail/mail.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RequestsModule } from '../requests/requests.module';
import { ServiceRequiredDocument } from '../legal-services/entities/service-required-document.entity';
import { Document } from './entities/document.entity';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';

const allowedMimeTypes = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

@Module({
  imports: [
    TypeOrmModule.forFeature([Document, ServiceRequiredDocument]),
    RequestsModule,
    MailModule,
    NotificationsModule,
    MulterModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        limits: { fileSize: (config.get<number>('uploads.maxSizeMb') ?? 10) * 1024 * 1024 },
        fileFilter: (_req, file, callback) => {
          callback(null, allowedMimeTypes.has(file.mimetype));
        },
        storage: diskStorage({
          destination: (_req, _file, callback) => {
            const uploadDir = resolve(config.get<string>('uploads.dir') ?? 'uploads');
            if (!existsSync(uploadDir)) {
              mkdirSync(uploadDir, { recursive: true });
            }
            callback(null, uploadDir);
          },
          filename: (_req, file, callback) => {
            callback(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`);
          },
        }),
      }),
    }),
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService],
})
export class DocumentsModule {}
