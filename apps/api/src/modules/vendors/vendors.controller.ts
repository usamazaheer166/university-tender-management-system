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
import { RoleCode, VendorStatus } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import {
  AddVendorDocumentDto,
  UpdateVendorProfileDto,
  VendorDecisionDto,
} from './dto/vendors.dto';
import { VendorsService } from './vendors.service';

@ApiTags('Vendors')
@ApiBearerAuth()
@Controller('vendors')
export class VendorsController {
  constructor(private readonly vendorsService: VendorsService) {}

  @Get()
  @Roles(
    RoleCode.PROCUREMENT_OFFICER,
    RoleCode.APPROVER,
    RoleCode.SUPER_ADMIN,
  )
  @ApiOperation({ summary: 'List registered vendors' })
  @ApiQuery({ name: 'status', required: false, enum: VendorStatus })
  findAll(
    @Query() query: PaginationQueryDto,
    @Query('status') status?: VendorStatus,
  ) {
    return this.vendorsService.findAll({
      page: query.page,
      pageSize: query.pageSize,
      search: query.search,
      status,
    });
  }

  @Get(':id')
  @Roles(
    RoleCode.VENDOR,
    RoleCode.PROCUREMENT_OFFICER,
    RoleCode.APPROVER,
    RoleCode.SUPER_ADMIN,
  )
  @ApiOperation({ summary: 'Get vendor profile and verification documents' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.vendorsService.findOne(id, user);
  }

  @Patch(':id')
  @Roles(RoleCode.VENDOR, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update vendor company profile' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVendorProfileDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.vendorsService.updateProfile(id, dto, user);
  }

  @Post(':id/documents')
  @Roles(RoleCode.VENDOR)
  @ApiOperation({ summary: 'Attach verification document to vendor profile' })
  addDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddVendorDocumentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.vendorsService.addDocument(id, dto, user);
  }

  @Post(':id/verify')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Verify and approve a vendor' })
  verify(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VendorDecisionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.vendorsService.setVerificationStatus(
      id,
      VendorStatus.VERIFIED,
      dto,
      actor.id,
    );
  }

  @Post(':id/request-info')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Request additional information from vendor' })
  requestInfo(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VendorDecisionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.vendorsService.setVerificationStatus(
      id,
      VendorStatus.INFO_REQUESTED,
      dto,
      actor.id,
    );
  }

  @Post(':id/reject')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Reject vendor verification' })
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VendorDecisionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.vendorsService.setVerificationStatus(
      id,
      VendorStatus.REJECTED,
      dto,
      actor.id,
    );
  }

  @Post(':id/suspend')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Suspend vendor account' })
  suspend(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VendorDecisionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.vendorsService.setVerificationStatus(
      id,
      VendorStatus.SUSPENDED,
      dto,
      actor.id,
    );
  }

  @Post(':id/reinstate')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Reinstate a suspended vendor' })
  reinstate(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VendorDecisionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.vendorsService.setVerificationStatus(
      id,
      VendorStatus.VERIFIED,
      dto,
      actor.id,
    );
  }

  @Get(':id/participation-history')
  @Roles(
    RoleCode.VENDOR,
    RoleCode.PROCUREMENT_OFFICER,
    RoleCode.APPROVER,
    RoleCode.SUPER_ADMIN,
  )
  @ApiOperation({ summary: 'Get vendor tender participation history' })
  getParticipationHistory(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.vendorsService.getParticipationHistory(id, user);
  }
}
