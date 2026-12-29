import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { ContractsService } from './contracts.service';
import {
  CreateContractDto,
  CreateMilestoneDto,
  PerformanceReviewDto,
  RecordDeliveryDto,
  UpdateContractDto,
} from './dto/contracts.dto';

@ApiTags('Contracts')
@ApiBearerAuth()
@Controller()
export class ContractsController {
  constructor(private readonly service: ContractsService) {}

  @Get('contracts')
  @Roles(
    RoleCode.VENDOR,
    RoleCode.DEPARTMENT_REP,
    RoleCode.PROCUREMENT_OFFICER,
    RoleCode.APPROVER,
    RoleCode.SUPER_ADMIN,
  )
  @ApiOperation({ summary: 'List contracts' })
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.service.findAll(user);
  }

  @Post('contracts')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create contract from an awarded tender' })
  create(@Body() dto: CreateContractDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.create(dto, actor.id);
  }

  @Get('contracts/:id')
  @Roles(
    RoleCode.VENDOR,
    RoleCode.DEPARTMENT_REP,
    RoleCode.PROCUREMENT_OFFICER,
    RoleCode.APPROVER,
    RoleCode.SUPER_ADMIN,
  )
  @ApiOperation({ summary: 'Get contract details and milestones' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.findOne(id, user);
  }

  @Patch('contracts/:id')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update contract terms, dates, or status' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateContractDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.update(id, dto, actor.id);
  }

  @Post('contracts/:id/milestones')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Add a delivery milestone to a contract' })
  addMilestone(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateMilestoneDto,
  ) {
    return this.service.addMilestone(id, dto);
  }

  @Post('milestones/:milestoneId/deliveries')
  @Roles(RoleCode.DEPARTMENT_REP, RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Record delivery and acceptance status for a milestone' })
  recordDelivery(
    @Param('milestoneId', ParseUUIDPipe) milestoneId: string,
    @Body() dto: RecordDeliveryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.recordDelivery(milestoneId, dto, actor.id);
  }

  @Post('contracts/:id/complete')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.APPROVER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Mark contract and tender as COMPLETED' })
  complete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.completeContract(id, actor.id);
  }

  @Post('contracts/:id/performance-reviews')
  @Roles(RoleCode.DEPARTMENT_REP, RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Submit post-delivery vendor performance review' })
  review(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PerformanceReviewDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.addPerformanceReview(id, dto, actor.id);
  }
}
