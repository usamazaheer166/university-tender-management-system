import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ProcurementRequestStatus, RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import {
  AddRequestCommentDto,
  ConvertToTenderDto,
  CreateProcurementRequestDto,
  DecisionReasonDto,
  UpdateProcurementRequestDto,
} from './dto/procurement-requests.dto';
import { ProcurementRequestsService } from './procurement-requests.service';

@ApiTags('Procurement Requests')
@ApiBearerAuth()
@Controller('procurement-requests')
export class ProcurementRequestsController {
  constructor(private readonly service: ProcurementRequestsService) {}

  @Get()
  @Roles(
    RoleCode.DEPARTMENT_REP,
    RoleCode.PROCUREMENT_OFFICER,
    RoleCode.APPROVER,
    RoleCode.SUPER_ADMIN,
  )
  @ApiOperation({ summary: 'List procurement requests (department-scoped for reps)' })
  @ApiQuery({ name: 'status', required: false, enum: ProcurementRequestStatus })
  @ApiQuery({ name: 'departmentId', required: false })
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PaginationQueryDto,
    @Query('status') status?: ProcurementRequestStatus,
    @Query('departmentId') departmentId?: string,
  ) {
    return this.service.findAll(user, {
      page: query.page,
      pageSize: query.pageSize,
      status,
      departmentId,
    });
  }

  @Post()
  @Roles(RoleCode.DEPARTMENT_REP, RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a procurement request draft' })
  create(
    @Body() dto: CreateProcurementRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.create(dto, user);
  }

  @Get(':id')
  @Roles(
    RoleCode.DEPARTMENT_REP,
    RoleCode.PROCUREMENT_OFFICER,
    RoleCode.APPROVER,
    RoleCode.SUPER_ADMIN,
  )
  @ApiOperation({ summary: 'Get procurement request details' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.findOne(id, user);
  }

  @Patch(':id')
  @Roles(RoleCode.DEPARTMENT_REP, RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update draft or changes-requested procurement request' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProcurementRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.update(id, dto, user);
  }

  @Post(':id/submit')
  @Roles(RoleCode.DEPARTMENT_REP, RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Submit or resubmit a procurement request' })
  submit(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.submit(id, user);
  }

  @Post(':id/review')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Move submitted request to UNDER_REVIEW' })
  startReview(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.startReview(id, user);
  }

  @Post(':id/request-changes')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Return procurement request for changes' })
  requestChanges(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DecisionReasonDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.requestChanges(id, dto, user);
  }

  @Post(':id/approve')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.APPROVER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Approve procurement request' })
  approve(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.approve(id, user);
  }

  @Post(':id/reject')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.APPROVER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Reject procurement request with mandatory reason' })
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DecisionReasonDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.reject(id, dto, user);
  }

  @Post(':id/comments')
  @Roles(
    RoleCode.DEPARTMENT_REP,
    RoleCode.PROCUREMENT_OFFICER,
    RoleCode.APPROVER,
    RoleCode.SUPER_ADMIN,
  )
  @ApiOperation({ summary: 'Add comment to procurement request' })
  addComment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddRequestCommentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.addComment(id, dto, user);
  }

  @Post(':id/convert-to-tender')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Convert an approved procurement request into a tender draft' })
  convertToTender(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConvertToTenderDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.convertToTender(id, dto, user);
  }
}
