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
import { RoleCode, TenderStatus } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import {
  AmendTenderDto,
  CreateTenderDto,
  ExtendTenderDeadlineDto,
  TenderActionReasonDto,
  UpdateTenderDto,
} from './dto/tenders.dto';
import { TendersService } from './tenders.service';

@ApiTags('Tenders')
@Controller('tenders')
export class TendersController {
  constructor(private readonly tendersService: TendersService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Public tender listing with filters and pagination' })
  @ApiQuery({ name: 'departmentId', required: false })
  @ApiQuery({ name: 'categoryId', required: false })
  @ApiQuery({ name: 'status', required: false, enum: TenderStatus })
  findAllPublic(
    @Query() query: PaginationQueryDto,
    @Query('departmentId') departmentId?: string,
    @Query('categoryId') categoryId?: string,
    @Query('status') status?: TenderStatus,
  ) {
    return this.tendersService.findAllPublic({
      page: query.page,
      pageSize: query.pageSize,
      search: query.search,
      departmentId,
      categoryId,
      status,
    });
  }

  @ApiBearerAuth()
  @Roles(
    RoleCode.PROCUREMENT_OFFICER,
    RoleCode.APPROVER,
    RoleCode.SUPER_ADMIN,
  )
  @Get('admin')
  @ApiOperation({ summary: 'Internal tender listing including drafts' })
  findAllAdmin(
    @Query() query: PaginationQueryDto,
    @Query('status') status?: TenderStatus,
    @Query('departmentId') departmentId?: string,
  ) {
    return this.tendersService.findAllAdmin({
      page: query.page,
      pageSize: query.pageSize,
      search: query.search,
      status,
      departmentId,
    });
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get tender details' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.tendersService.findOne(id);
  }

  @ApiBearerAuth()
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @Post()
  @ApiOperation({ summary: 'Create a tender draft' })
  create(@Body() dto: CreateTenderDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.tendersService.create(dto, actor.id);
  }

  @ApiBearerAuth()
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Update a tender draft' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTenderDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.tendersService.update(id, dto, actor.id);
  }

  @ApiBearerAuth()
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @Post(':id/publish')
  @ApiOperation({ summary: 'Publish a tender and open it for bidding' })
  publish(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.tendersService.publish(id, actor.id);
  }

  @ApiBearerAuth()
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @Post(':id/amend')
  @ApiOperation({ summary: 'Publish a tender amendment notice' })
  amend(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AmendTenderDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.tendersService.amend(id, dto, actor.id);
  }

  @ApiBearerAuth()
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @Post(':id/extend')
  @ApiOperation({ summary: 'Extend tender submission deadline with mandatory reason' })
  extend(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ExtendTenderDeadlineDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.tendersService.extendDeadline(id, dto, actor.id);
  }

  @ApiBearerAuth()
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @Post(':id/suspend')
  @ApiOperation({ summary: 'Suspend a tender' })
  suspend(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: TenderActionReasonDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.tendersService.transitionWithReason(
      id,
      TenderStatus.SUSPENDED,
      dto,
      actor.id,
    );
  }

  @ApiBearerAuth()
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel a tender' })
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: TenderActionReasonDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.tendersService.transitionWithReason(
      id,
      TenderStatus.CANCELLED,
      dto,
      actor.id,
    );
  }

  @ApiBearerAuth()
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @Post(':id/close')
  @ApiOperation({ summary: 'Close an open tender' })
  close(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: TenderActionReasonDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.tendersService.transitionWithReason(
      id,
      TenderStatus.CLOSED,
      dto,
      actor.id,
    );
  }

  @Public()
  @Get(':id/timeline')
  @ApiOperation({ summary: 'Get tender status transition timeline' })
  getTimeline(@Param('id', ParseUUIDPipe) id: string) {
    return this.tendersService.getTimeline(id);
  }
}
