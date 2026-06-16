import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';

export type CreateNotificationInput = {
  userId?: number | null;
  roleTarget?: string | null;
  requestId?: number | null;
  type: string;
  title: string;
  message: string;
};

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationsRepository: Repository<Notification>,
  ) {}

  create(input: CreateNotificationInput) {
    return this.notificationsRepository.save(this.notificationsRepository.create(input));
  }

  createForAdmin(input: Omit<CreateNotificationInput, 'userId' | 'roleTarget'>) {
    return this.create({ ...input, userId: null, roleTarget: 'admin' });
  }

  listForUser(userId: number) {
    return this.notificationsRepository.find({
      where: { userId, roleTarget: IsNull() },
      relations: ['request'],
      order: { createdAt: 'DESC' },
    });
  }

  listForAdmin() {
    return this.notificationsRepository.find({
      where: { roleTarget: 'admin' },
      relations: ['request'],
      order: { createdAt: 'DESC' },
    });
  }

  async markRead(userId: number, notificationId: number) {
    const notification = await this.notificationsRepository.findOne({
      where: { id: notificationId, userId },
    });
    if (!notification) {
      return { updated: false };
    }
    notification.readAt = new Date();
    await this.notificationsRepository.save(notification);
    return { updated: true };
  }

  async markAllRead(userId: number) {
    await this.notificationsRepository.update({ userId, roleTarget: IsNull(), readAt: IsNull() }, { readAt: new Date() });
    return { updated: true };
  }

  async markAdminRead(notificationId: number) {
    const notification = await this.notificationsRepository.findOne({
      where: { id: notificationId, roleTarget: 'admin' },
    });
    if (!notification) {
      return { updated: false };
    }
    notification.readAt = new Date();
    await this.notificationsRepository.save(notification);
    return { updated: true };
  }

  async markAllAdminRead() {
    await this.notificationsRepository.update({ roleTarget: 'admin', readAt: IsNull() }, { readAt: new Date() });
    return { updated: true };
  }
}
