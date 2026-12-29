import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ContractStatus,
  MilestoneStatus,
  RoleCode,
  TenderStatus,
} from '@prisma/client';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  CreateContractDto,
  CreateMilestoneDto,
  PerformanceReviewDto,
  RecordDeliveryDto,
  UpdateContractDto,
} from './dto/contracts.dto';

@Injectable()
export class ContractsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  findAll(user: AuthenticatedUser) {
    const isVendor =
      user.roles.includes(RoleCode.VENDOR) && user.vendorId !== null;
    return this.prisma.contract.findMany({
      where: isVendor ? { vendorId: user.vendorId! } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        tender: { select: { id: true, referenceNumber: true, title: true } },
        vendor: { select: { id: true, companyName: true } },
        milestones: true,
      },
    });
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const contract = await this.prisma.contract.findUnique({
      where: { id },
      include: {
        tender: true,
        vendor: true,
        milestones: { include: { deliveries: true } },
        documents: { include: { fileObject: true } },
        performanceReviews: true,
      },
    });
    if (!contract) throw new NotFoundException('Contract not found');

    if (
      user.roles.includes(RoleCode.VENDOR) &&
      contract.vendorId !== user.vendorId
    ) {
      throw new ForbiddenException('You can only access your own contracts');
    }
    return contract;
  }

  async create(dto: CreateContractDto, actorId: string) {
    const count = await this.prisma.contract.count();
    const contractNumber = `CNT/${new Date().getUTCFullYear()}/${String(count + 1).padStart(4, '0')}`;

    const contract = await this.prisma.$transaction(async (tx) => {
      const created = await tx.contract.create({
        data: {
          tenderId: dto.tenderId,
          vendorId: dto.vendorId,
          contractNumber,
          amount: dto.amount,
          startDate: new Date(dto.startDate),
          endDate: new Date(dto.endDate),
          terms: dto.terms,
          status: ContractStatus.ACTIVE,
        },
      });

      await tx.tender.update({
        where: { id: dto.tenderId },
        data: { status: TenderStatus.CONTRACT_ACTIVE },
      });

      return created;
    });

    await this.auditLogs.record({
      actorId,
      action: 'CONTRACT_CREATED',
      entityType: 'Contract',
      entityId: contract.id,
      metadata: { contractNumber, tenderId: dto.tenderId },
    });

    return contract;
  }

  async update(id: string, dto: UpdateContractDto, actorId: string) {
    const updated = await this.prisma.contract.update({
      where: { id },
      data: {
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.endDate !== undefined ? { endDate: new Date(dto.endDate) } : {}),
        ...(dto.terms !== undefined ? { terms: dto.terms } : {}),
      },
    });

    await this.auditLogs.record({
      actorId,
      action: 'CONTRACT_UPDATED',
      entityType: 'Contract',
      entityId: id,
      metadata: { status: dto.status },
    });

    return updated;
  }

  addMilestone(contractId: string, dto: CreateMilestoneDto) {
    return this.prisma.contractMilestone.create({
      data: {
        contractId,
        title: dto.title,
        description: dto.description,
        dueDate: new Date(dto.dueDate),
        paymentAmount: dto.paymentAmount,
      },
    });
  }

  async recordDelivery(
    milestoneId: string,
    dto: RecordDeliveryDto,
    actorId: string,
  ) {
    const [delivery] = await this.prisma.$transaction([
      this.prisma.contractDelivery.create({
        data: {
          milestoneId,
          responsibleDepartmentId: dto.responsibleDepartmentId,
          deliveredAt: new Date(),
          acceptanceStatus: dto.acceptanceStatus,
          notes: dto.notes,
        },
      }),
      this.prisma.contractMilestone.update({
        where: { id: milestoneId },
        data: {
          status:
            dto.acceptanceStatus === 'ACCEPTED'
              ? MilestoneStatus.ACCEPTED
              : MilestoneStatus.DELIVERED,
        },
      }),
    ]);

    await this.auditLogs.record({
      actorId,
      action: 'CONTRACT_DELIVERY_RECORDED',
      entityType: 'ContractMilestone',
      entityId: milestoneId,
      metadata: { acceptanceStatus: dto.acceptanceStatus },
    });

    return delivery;
  }

  async completeContract(id: string, actorId: string) {
    const contract = await this.prisma.contract.findUnique({ where: { id } });
    if (!contract) throw new NotFoundException('Contract not found');

    const [updated] = await this.prisma.$transaction([
      this.prisma.contract.update({
        where: { id },
        data: { status: ContractStatus.COMPLETED },
      }),
      this.prisma.tender.update({
        where: { id: contract.tenderId },
        data: { status: TenderStatus.COMPLETED },
      }),
    ]);

    await this.auditLogs.record({
      actorId,
      action: 'CONTRACT_COMPLETED',
      entityType: 'Contract',
      entityId: id,
    });

    return updated;
  }

  async addPerformanceReview(
    contractId: string,
    dto: PerformanceReviewDto,
    actorId: string,
  ) {
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
    });
    if (!contract) throw new NotFoundException('Contract not found');

    return this.prisma.vendorPerformanceReview.create({
      data: {
        contractId,
        vendorId: contract.vendorId,
        rating: dto.rating,
        comments: dto.comments,
        reviewedById: actorId,
      },
    });
  }
}
