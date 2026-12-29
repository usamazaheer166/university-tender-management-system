import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditSeverity, BidStatus, TenderStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreateOpeningEventDto, RecordBidOpeningDto } from './dto/bid-opening.dto';

@Injectable()
export class BidOpeningService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async createEvent(
    tenderId: string,
    dto: CreateOpeningEventDto,
    actorId: string,
  ) {
    const tender = await this.prisma.tender.findUnique({
      where: { id: tenderId },
    });
    if (!tender) throw new NotFoundException('Tender not found');

    if (new Date() < tender.submissionDeadline) {
      throw new BadRequestException(
        'Cannot open bids before the tender submission deadline',
      );
    }

    const event = await this.prisma.$transaction(async (tx) => {
      const created = await tx.openingEvent.create({
        data: {
          tenderId,
          stage: dto.stage,
          scheduledAt: new Date(dto.scheduledAt),
          openedAt: new Date(),
          minutes: dto.minutes,
          presidingOfficerId: actorId,
        },
      });

      if (tender.status === TenderStatus.CLOSED || tender.status === TenderStatus.OPEN) {
        await tx.tender.update({
          where: { id: tenderId },
          data: { status: TenderStatus.OPENING },
        });
      }

      return created;
    });

    await this.auditLogs.record({
      actorId,
      action: `BID_OPENING_${dto.stage}_STARTED`,
      entityType: 'OpeningEvent',
      entityId: event.id,
      severity: AuditSeverity.WARNING,
      metadata: { tenderId, stage: dto.stage },
    });

    return event;
  }

  findByTender(tenderId: string) {
    return this.prisma.openingEvent.findMany({
      where: { tenderId },
      orderBy: { createdAt: 'asc' },
      include: {
        presidingOfficer: { select: { id: true, fullName: true } },
        records: true,
      },
    });
  }

  async recordBid(
    openingEventId: string,
    dto: RecordBidOpeningDto,
    actorId: string,
  ) {
    const event = await this.prisma.openingEvent.findUnique({
      where: { id: openingEventId },
    });
    if (!event) throw new NotFoundException('Opening event not found');

    const [record] = await this.prisma.$transaction([
      this.prisma.openingRecord.create({
        data: {
          openingEventId,
          bidId: dto.bidId,
          receiptNumber: dto.receiptNumber,
          isPresent: dto.isPresent ?? true,
          notes: dto.notes,
        },
      }),
      this.prisma.bid.update({
        where: { id: dto.bidId },
        data: { status: BidStatus.OPENED },
      }),
    ]);

    await this.auditLogs.record({
      actorId,
      action: 'BID_OPENING_RECORDED',
      entityType: 'OpeningRecord',
      entityId: record.id,
      metadata: { openingEventId, bidId: dto.bidId, receiptNumber: dto.receiptNumber },
    });

    return record;
  }
}
