import { Injectable } from '@nestjs/common';
import { TenderStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardSummary() {
    const now = new Date();
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const [
      totalTenders,
      openTenders,
      closingSoonTenders,
      closedTenders,
      underEvaluationTenders,
      awardedTenders,
      registeredVendors,
      submittedBids,
    ] = await this.prisma.$transaction([
      this.prisma.tender.count(),
      this.prisma.tender.count({ where: { status: TenderStatus.OPEN } }),
      this.prisma.tender.count({
        where: {
          status: TenderStatus.OPEN,
          submissionDeadline: { gte: now, lte: sevenDaysFromNow },
        },
      }),
      this.prisma.tender.count({ where: { status: TenderStatus.CLOSED } }),
      this.prisma.tender.count({
        where: { status: TenderStatus.UNDER_EVALUATION },
      }),
      this.prisma.tender.count({ where: { status: TenderStatus.AWARDED } }),
      this.prisma.vendor.count(),
      this.prisma.bid.count({ where: { submittedAt: { not: null } } }),
    ]);

    return {
      totalTenders,
      openTenders,
      closingSoonTenders,
      closedTenders,
      underEvaluationTenders,
      awardedTenders,
      registeredVendors,
      submittedBids,
    };
  }

  getTenderRegister() {
    return this.prisma.tender.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        referenceNumber: true,
        title: true,
        status: true,
        estimatedBudget: true,
        publishedAt: true,
        submissionDeadline: true,
        department: { select: { code: true, name: true } },
        category: { select: { code: true, name: true } },
      },
    });
  }

  getVendorParticipation() {
    return this.prisma.vendor.findMany({
      orderBy: { companyName: 'asc' },
      select: {
        id: true,
        companyName: true,
        registrationNumber: true,
        status: true,
        _count: { select: { bids: true, awards: true, contracts: true } },
      },
    });
  }

  getBidReceiptRegister() {
    return this.prisma.bidSubmissionReceipt.findMany({
      orderBy: { serverSubmittedAt: 'desc' },
      include: {
        bid: {
          select: {
            id: true,
            status: true,
            vendor: { select: { id: true, companyName: true } },
          },
        },
      },
    });
  }

  getEvaluationSummary() {
    return this.prisma.evaluationRecommendation.findMany({
      orderBy: { finalizedAt: 'desc' },
      include: {
        tender: { select: { id: true, referenceNumber: true, title: true } },
        committee: { select: { id: true, name: true } },
        recommendedBid: {
          select: {
            id: true,
            vendor: { select: { id: true, companyName: true } },
          },
        },
      },
    });
  }

  getAwardRegister() {
    return this.prisma.tenderAward.findMany({
      orderBy: { awardedAt: 'desc' },
      include: {
        tender: { select: { id: true, referenceNumber: true, title: true } },
        winningVendor: { select: { id: true, companyName: true } },
        awardNotice: true,
      },
    });
  }

  getContractStatusReport() {
    return this.prisma.contract.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        tender: { select: { id: true, referenceNumber: true, title: true } },
        vendor: { select: { id: true, companyName: true } },
        milestones: { select: { id: true, title: true, status: true, dueDate: true } },
      },
    });
  }

  toCsv(rows: Array<Record<string, unknown>>): string {
    if (rows.length === 0) return '';
    const headers = Object.keys(rows[0]);
    const escape = (val: unknown) => {
      const str =
        val === null || val === undefined
          ? ''
          : typeof val === 'object'
            ? JSON.stringify(val)
            : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };
    const lines = [
      headers.join(','),
      ...rows.map((row) => headers.map((h) => escape(row[h])).join(',')),
    ];
    return lines.join('\n');
  }
}
