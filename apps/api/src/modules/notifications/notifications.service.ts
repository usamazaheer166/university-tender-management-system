import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  findMyNotifications(userId: string, page = 1, pageSize = 20) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async getUnreadCount(userId: string) {
    const unreadCount = await this.prisma.notification.count({
      where: { userId, isRead: false },
    });
    return { unreadCount };
  }

  markRead(id: string, userId: string) {
    return this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true, readAt: new Date() },
    });
  }

  markAllRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }

  getPreferences(userId: string) {
    return this.prisma.notificationPreference.findMany({
      where: { userId },
    });
  }

  upsertPreference(
    userId: string,
    dto: {
      eventType: string;
      inAppEnabled: boolean;
      emailEnabled: boolean;
      pushEnabled: boolean;
    },
  ) {
    return this.prisma.notificationPreference.upsert({
      where: { userId_eventType: { userId, eventType: dto.eventType } },
      update: {
        inAppEnabled: dto.inAppEnabled,
        emailEnabled: dto.emailEnabled,
        pushEnabled: dto.pushEnabled,
      },
      create: {
        userId,
        ...dto,
      },
    });
  }

  async notifyUser(params: {
    userId: string;
    eventType: string;
    title: string;
    message: string;
    entityType?: string;
    entityId?: string;
    email?: string;
  }) {
    await this.prisma.notification.create({
      data: {
        userId: params.userId,
        eventType: params.eventType,
        title: params.title,
        message: params.message,
        entityType: params.entityType,
        entityId: params.entityId,
      },
    });

    if (params.email) {
      await this.prisma.emailOutbox.create({
        data: {
          toEmail: params.email,
          subject: params.title,
          template: params.eventType,
          payload: { message: params.message },
        },
      });
    }
  }
}
