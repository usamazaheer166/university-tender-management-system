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
import { RoleCode, UserStatus } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import {
  AssignUserRolesDto,
  CreateStaffUserDto,
  UpdateUserDto,
  UpdateUserStatusDto,
} from './dto/users.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'List users (Super Admin)' })
  @ApiQuery({ name: 'status', required: false, enum: UserStatus })
  @ApiQuery({ name: 'role', required: false, enum: RoleCode })
  findAll(
    @Query() query: PaginationQueryDto,
    @Query('status') status?: UserStatus,
    @Query('role') role?: RoleCode,
  ) {
    return this.usersService.findAll({
      page: query.page,
      pageSize: query.pageSize,
      search: query.search,
      status,
      role,
    });
  }

  @Post()
  @ApiOperation({ summary: 'Create a staff user account (Super Admin)' })
  createStaff(
    @Body() dto: CreateStaffUserDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.createStaff(dto, actor.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user details by ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update user profile fields' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.update(id, dto, actor.id);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Activate, suspend, or deactivate user account' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.updateStatus(id, dto, actor.id);
  }

  @Patch(':id/roles')
  @ApiOperation({ summary: 'Assign roles to a user' })
  assignRoles(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignUserRolesDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.assignRoles(id, dto, actor.id);
  }
}
