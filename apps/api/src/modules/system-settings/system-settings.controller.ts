import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { AuditSeverity, Prisma, RoleCode } from '@prisma/client';
import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PrismaService } from '../../database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

class UpsertSettingDto {
  @ApiProperty({ example: 'tender.referenceFormat' })
  @IsString()
  @IsNotEmpty()
  key!: string;

  @ApiProperty({ example: { prefix: 'UNI/PROC', allowBidWithdrawal: true } })
  @IsObject()
  value!: Record<string, unknown>;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;
}

@ApiTags('System Settings')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN)
@Controller('system-settings')
export class SystemSettingsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List system configuration settings' })
  findAll() {
    return this.prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
  }

  @Patch()
  @ApiOperation({ summary: 'Create or update a system setting' })
  async upsert(
    @Body() dto: UpsertSettingDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    const setting = await this.prisma.systemSetting.upsert({
      where: { key: dto.key },
      update: {
        value: dto.value as Prisma.InputJsonValue,
        description: dto.description,
      },
      create: {
        key: dto.key,
        value: dto.value as Prisma.InputJsonValue,
        description: dto.description,
      },
    });

    await this.auditLogs.record({
      actorId: actor.id,
      action: 'SYSTEM_SETTING_UPDATED',
      entityType: 'SystemSetting',
      entityId: setting.id,
      severity: AuditSeverity.WARNING,
      metadata: { key: dto.key },
    });

    return setting;
  }
}
