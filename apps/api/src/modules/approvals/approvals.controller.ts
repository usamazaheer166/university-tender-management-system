import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApprovalDecisionType, RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { ApprovalsService } from './approvals.service';
import { ApprovalActionDto, CreateAwardDto } from './dto/approvals.dto';

@ApiTags('Approvals & Awards')
@Controller()
export class ApprovalsController {
  constructor(private readonly service: ApprovalsService) {}

  @ApiBearerAuth()
  @Roles(RoleCode.APPROVER, RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @Get('approvals')
  @ApiOperation({ summary: 'List award approval queue' })
  findQueue() {
    return this.service.findQueue();
  }

  @ApiBearerAuth()
  @Roles(RoleCode.APPROVER, RoleCode.SUPER_ADMIN)
  @Post('approvals/:id/approve')
  @ApiOperation({ summary: 'Approve evaluation recommendation' })
  approve(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApprovalActionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.decide(id, ApprovalDecisionType.APPROVE, dto, actor.id);
  }

  @ApiBearerAuth()
  @Roles(RoleCode.APPROVER, RoleCode.SUPER_ADMIN)
  @Post('approvals/:id/reject')
  @ApiOperation({ summary: 'Reject evaluation recommendation with mandatory reason' })
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApprovalActionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.decide(id, ApprovalDecisionType.REJECT, dto, actor.id);
  }

  @ApiBearerAuth()
  @Roles(RoleCode.APPROVER, RoleCode.SUPER_ADMIN)
  @Post('approvals/:id/send-back')
  @ApiOperation({ summary: 'Send recommendation back for revision' })
  sendBack(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApprovalActionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.decide(id, ApprovalDecisionType.SEND_BACK, dto, actor.id);
  }

  @ApiBearerAuth()
  @Roles(RoleCode.APPROVER, RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @Post('tenders/:tenderId/award')
  @ApiOperation({ summary: 'Issue award to winning vendor after approval' })
  issueAward(
    @Param('tenderId', ParseUUIDPipe) tenderId: string,
    @Body() dto: CreateAwardDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.issueAward(tenderId, dto, actor.id);
  }

  @ApiBearerAuth()
  @Roles(RoleCode.APPROVER, RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @Post('awards/:awardId/publish-notice')
  @ApiOperation({ summary: 'Publish public award notice' })
  publishNotice(
    @Param('awardId', ParseUUIDPipe) awardId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.publishAwardNotice(awardId, actor.id);
  }

  @Public()
  @Get('public-awards')
  @ApiOperation({ summary: 'List authorized public award notices' })
  listPublicAwards() {
    return this.service.listPublicAwards();
  }
}
