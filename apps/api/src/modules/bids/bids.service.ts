import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AuditSeverity,
  BidStatus,
  OpeningStage,
  Prisma,
  RoleCode,
  TenderStatus,
  VendorStatus,
} from '@prisma/client';
import { createHash } from 'crypto';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { UpdateBidDraftDto, WithdrawBidDto } from './dto/bids.dto';

@Injectable()
export class BidsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  private async getVendorForUser(user: AuthenticatedUser) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { userId: user.id },
    });
    if (!vendor) {
      throw new ForbiddenException('Only registered vendors can manage bids');
    }
    if (vendor.status !== VendorStatus.VERIFIED) {
      throw new ForbiddenException('Vendor account must be VERIFIED to bid');
    }
    return vendor;
  }

  async startBid(tenderId: string, user: AuthenticatedUser) {
    const vendor = await this.getVendorForUser(user);
    const tender = await this.prisma.tender.findUnique({
      where: { id: tenderId },
    });
    if (!tender) throw new NotFoundException('Tender not found');

    if (tender.status !== TenderStatus.OPEN) {
      throw new BadRequestException('Tender is not open for bidding');
    }
    if (new Date() > tender.submissionDeadline) {
      throw new BadRequestException('Tender submission deadline has passed');
    }

    const existing = await this.prisma.bid.findUnique({
      where: { tenderId_vendorId: { tenderId, vendorId: vendor.id } },
    });
    if (existing) {
      if (existing.status !== BidStatus.DRAFT) {
        throw new ConflictException('You have already submitted a bid for this tender');
      }
      return existing;
    }

    return this.prisma.bid.create({
      data: {
        tenderId,
        vendorId: vendor.id,
        status: BidStatus.DRAFT,
      },
    });
  }

  async findMyBids(user: AuthenticatedUser) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { userId: user.id },
    });
    if (!vendor) return [];

    return this.prisma.bid.findMany({
      where: { vendorId: vendor.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        tender: {
          select: {
            id: true,
            referenceNumber: true,
            title: true,
            status: true,
            submissionDeadline: true,
          },
        },
        submissionReceipt: true,
      },
    });
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const bid = await this.prisma.bid.findUnique({
      where: { id },
      include: {
        tender: { include: { openingEvents: true } },
        vendor: { select: { id: true, userId: true, companyName: true } },
        technicalResponse: true,
        financialLines: true,
        documents: { include: { fileObject: true } },
        submissionReceipt: true,
      },
    });
    if (!bid) throw new NotFoundException('Bid not found');

    const isOwner = bid.vendor.userId === user.id;
    const isAdminWithExplicitPerm =
      user.roles.includes(RoleCode.SUPER_ADMIN) &&
      user.permissions.includes('bids:read_confidential');
    const isStaffOrCommittee = user.roles.some((r) =>
      (
        [
          RoleCode.PROCUREMENT_OFFICER,
          RoleCode.EVALUATION_MEMBER,
          RoleCode.APPROVER,
        ] as RoleCode[]
      ).includes(r),
    );

    if (!isOwner && !isStaffOrCommittee && !isAdminWithExplicitPerm) {
      throw new ForbiddenException('You cannot access another vendor’s bid');
    }

    if (!isOwner && !isAdminWithExplicitPerm) {
      const technicalOpened = bid.tender.openingEvents.some(
        (e) => e.openedAt !== null,
      );
      if (!technicalOpened) {
        throw new ForbiddenException(
          'Bid contents are confidential until authorized opening stage',
        );
      }

      const financialOpened = bid.tender.openingEvents.some(
        (e) =>
          e.openedAt !== null &&
          (e.stage === OpeningStage.FINANCIAL ||
            e.stage === OpeningStage.COMBINED),
      );

      if (!financialOpened) {
        return {
          ...bid,
          totalFinancialAmount: null,
          financialLines: [],
          documents: bid.documents.filter((d) => d.envelopeType !== 'FINANCIAL'),
        };
      }
    }

    if (!isOwner) {
      await this.auditLogs.record({
        actorId: user.id,
        action: 'SENSITIVE_BID_ACCESSED',
        entityType: 'Bid',
        entityId: bid.id,
        severity: AuditSeverity.WARNING,
      });
    }

    return bid;
  }

  async updateDraft(id: string, dto: UpdateBidDraftDto, user: AuthenticatedUser) {
    const bid = await this.prisma.bid.findUnique({
      where: { id },
      include: { vendor: true, tender: true },
    });
    if (!bid) throw new NotFoundException('Bid not found');
    if (bid.vendor.userId !== user.id) {
      throw new ForbiddenException('You can only edit your own bid');
    }
    if (bid.status !== BidStatus.DRAFT) {
      throw new BadRequestException('Only DRAFT bids can be modified');
    }
    if (new Date() > bid.tender.submissionDeadline) {
      throw new BadRequestException('Tender submission deadline has passed');
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.proposalSummary !== undefined || dto.technicalResponses !== undefined) {
        await tx.bidTechnicalResponse.upsert({
          where: { bidId: id },
          update: {
            ...(dto.proposalSummary !== undefined
              ? { proposalSummary: dto.proposalSummary }
              : {}),
            ...(dto.technicalResponses !== undefined
              ? {
                  responses: dto.technicalResponses as Prisma.InputJsonValue,
                }
              : {}),
          },
          create: {
            bidId: id,
            proposalSummary: dto.proposalSummary ?? '',
            responses: (dto.technicalResponses ?? {}) as Prisma.InputJsonValue,
          },
        });
      }

      let totalFinancialAmount: number | undefined;
      if (dto.financialLines) {
        await tx.bidFinancialLine.deleteMany({ where: { bidId: id } });
        const lines = dto.financialLines.map((line) => {
          const taxRate = line.taxRate ?? 0;
          const subtotal = line.unitPrice * line.quantity;
          const lineTotal = subtotal + (subtotal * taxRate) / 100;
          return {
            bidId: id,
            tenderItemId: line.tenderItemId ?? null,
            unitPrice: line.unitPrice,
            quantity: line.quantity,
            taxRate,
            lineTotal,
            deliveryTime: line.deliveryTime ?? null,
            commercialTerms: line.commercialTerms ?? null,
          };
        });
        await tx.bidFinancialLine.createMany({ data: lines });
        totalFinancialAmount = lines.reduce((sum, l) => sum + l.lineTotal, 0);
      }

      if (dto.documents) {
        await tx.bidDocument.deleteMany({ where: { bidId: id } });
        await tx.bidDocument.createMany({
          data: dto.documents.map((doc) => ({
            bidId: id,
            fileObjectId: doc.fileObjectId,
            envelopeType: doc.envelopeType,
            documentType: doc.documentType,
          })),
        });
      }

      return tx.bid.update({
        where: { id },
        data: {
          ...(dto.eligibilityConfirmed !== undefined
            ? { eligibilityConfirmed: dto.eligibilityConfirmed }
            : {}),
          ...(totalFinancialAmount !== undefined
            ? { totalFinancialAmount }
            : {}),
        },
        include: {
          technicalResponse: true,
          financialLines: true,
          documents: true,
        },
      });
    });
  }

  async submit(id: string, user: AuthenticatedUser, ipAddress?: string) {
    const serverNow = new Date();

    const receipt = await this.prisma.$transaction(async (tx) => {
      const bid = await tx.bid.findUnique({
        where: { id },
        include: {
          vendor: true,
          tender: true,
          technicalResponse: true,
          financialLines: true,
        },
      });

      if (!bid) throw new NotFoundException('Bid not found');
      if (bid.vendor.userId !== user.id) {
        throw new ForbiddenException('You can only submit your own bid');
      }
      if (bid.status !== BidStatus.DRAFT) {
        throw new ConflictException('Bid has already been submitted or locked');
      }
      if (bid.tender.status !== TenderStatus.OPEN) {
        throw new BadRequestException('Tender is not open for submission');
      }
      if (serverNow > bid.tender.submissionDeadline) {
        throw new BadRequestException(
          'Submission rejected: server deadline has passed',
        );
      }
      if (!bid.eligibilityConfirmed) {
        throw new BadRequestException('Eligibility declarations must be confirmed');
      }
      if (!bid.technicalResponse) {
        throw new BadRequestException('Technical proposal is required');
      }
      if (bid.financialLines.length === 0) {
        throw new BadRequestException('Financial price schedule is required');
      }

      await tx.bid.update({
        where: { id },
        data: {
          status: BidStatus.RECEIVED_LOCKED,
          submittedAt: serverNow,
        },
      });

      const versionCount = await tx.bidVersion.count({ where: { bidId: id } });
      await tx.bidVersion.create({
        data: {
          bidId: id,
          versionNumber: versionCount + 1,
          snapshot: {
            submittedAt: serverNow.toISOString(),
            totalFinancialAmount: bid.totalFinancialAmount?.toString() ?? '0',
          },
        },
      });

      const receiptNumber = `RCPT-${bid.tender.referenceNumber}-${Date.now()}`;
      const checksum = createHash('sha256')
        .update(`${bid.id}:${bid.tenderId}:${serverNow.toISOString()}`)
        .digest('hex');

      return tx.bidSubmissionReceipt.create({
        data: {
          bidId: id,
          receiptNumber,
          tenderReference: bid.tender.referenceNumber,
          serverSubmittedAt: serverNow,
          checksum,
        },
      });
    });

    await this.auditLogs.record({
      actorId: user.id,
      action: 'BID_SUBMITTED',
      entityType: 'Bid',
      entityId: id,
      ipAddress,
      metadata: {
        receiptNumber: receipt.receiptNumber,
        serverSubmittedAt: receipt.serverSubmittedAt.toISOString(),
      },
    });

    return receipt;
  }

  async withdraw(id: string, dto: WithdrawBidDto, user: AuthenticatedUser) {
    const serverNow = new Date();
    const bid = await this.prisma.bid.findUnique({
      where: { id },
      include: { vendor: true, tender: true },
    });

    if (!bid) throw new NotFoundException('Bid not found');
    if (bid.vendor.userId !== user.id) {
      throw new ForbiddenException('You can only withdraw your own bid');
    }
    if (serverNow > bid.tender.submissionDeadline) {
      throw new BadRequestException(
        'Cannot withdraw bid after the submission deadline',
      );
    }

    const updated = await this.prisma.$transaction([
      this.prisma.bid.update({
        where: { id },
        data: { status: BidStatus.WITHDRAWN },
      }),
      this.prisma.bidWithdrawal.create({
        data: {
          bidId: id,
          reason: dto.reason,
          withdrawnById: user.id,
        },
      }),
    ]);

    await this.auditLogs.record({
      actorId: user.id,
      action: 'BID_WITHDRAWN',
      entityType: 'Bid',
      entityId: id,
      severity: AuditSeverity.WARNING,
      metadata: { reason: dto.reason },
    });

    return updated[0];
  }
}
