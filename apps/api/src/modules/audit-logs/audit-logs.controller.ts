import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AuditSeverity, RoleCode } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { AuditLogsService } from './audit-logs.service';

@ApiTags('Audit Logs')
@ApiBearerAuth()
@Controller('audit-logs')
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Get()
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.APPROVER, RoleCode.PROCUREMENT_OFFICER)
  @ApiOperation({ summary: 'List append-only audit log entries' })
  @ApiQuery({ name: 'actorId', required: false })
  @ApiQuery({ name: 'entityType', required: false })
  @ApiQuery({ name: 'action', required: false })
  @ApiQuery({ name: 'severity', required: false, enum: AuditSeverity })
  findAll(
    @Query() query: PaginationQueryDto,
    @Query('actorId') actorId?: string,
    @Query('entityType') entityType?: string,
    @Query('action') action?: string,
    @Query('severity') severity?: AuditSeverity,
  ) {
    return this.auditLogsService.findAll({
      page: query.page,
      pageSize: query.pageSize,
      actorId,
      entityType,
      action,
      severity,
    });
  }
}
