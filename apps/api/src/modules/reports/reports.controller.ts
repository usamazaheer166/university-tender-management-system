import { Controller, Get, Header, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { ReportsService } from './reports.service';

@ApiTags('Dashboards & Reports')
@ApiBearerAuth()
@Controller()
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Get('dashboards/summary')
  @ApiOperation({ summary: 'Get role-authorized procurement dashboard KPIs' })
  getDashboardSummary() {
    return this.service.getDashboardSummary();
  }

  @Get('reports/tender-register')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.APPROVER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Tender register report (JSON or CSV)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'csv'] })
  @Header('Cache-Control', 'no-store')
  async tenderRegister(@Query('format') format?: string) {
    const rows = await this.service.getTenderRegister();
    if (format === 'csv') {
      return {
        format: 'csv',
        content: this.service.toCsv(rows as unknown as Array<Record<string, unknown>>),
      };
    }
    return rows;
  }

  @Get('reports/vendor-participation')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.APPROVER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Vendor participation report' })
  vendorParticipation() {
    return this.service.getVendorParticipation();
  }

  @Get('reports/bid-receipts')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.APPROVER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Bid receipt register' })
  bidReceipts() {
    return this.service.getBidReceiptRegister();
  }

  @Get('reports/evaluations')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.APPROVER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Evaluation summary report' })
  evaluations() {
    return this.service.getEvaluationSummary();
  }

  @Get('reports/awards')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.APPROVER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Award register report' })
  awards() {
    return this.service.getAwardRegister();
  }

  @Get('reports/contracts')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.APPROVER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Contract status report' })
  contracts() {
    return this.service.getContractStatusReport();
  }
}
