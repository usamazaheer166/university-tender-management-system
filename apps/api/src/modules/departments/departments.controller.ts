import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { DepartmentsService } from './departments.service';
import {
  AssignDepartmentMemberDto,
  CreateDepartmentDto,
  UpdateDepartmentDto,
} from './dto/departments.dto';

@ApiTags('Departments')
@Controller('departments')
export class DepartmentsController {
  constructor(private readonly departmentsService: DepartmentsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List university departments' })
  findAll() {
    return this.departmentsService.findAll();
  }

  @ApiBearerAuth()
  @Get(':id')
  @ApiOperation({ summary: 'Get department details and assigned representatives' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.departmentsService.findOne(id);
  }

  @ApiBearerAuth()
  @Roles(RoleCode.SUPER_ADMIN)
  @Post()
  @ApiOperation({ summary: 'Create a department (Super Admin)' })
  create(@Body() dto: CreateDepartmentDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.departmentsService.create(dto, actor.id);
  }

  @ApiBearerAuth()
  @Roles(RoleCode.SUPER_ADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Update a department (Super Admin)' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDepartmentDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.departmentsService.update(id, dto, actor.id);
  }

  @ApiBearerAuth()
  @Roles(RoleCode.SUPER_ADMIN)
  @Post(':id/members')
  @ApiOperation({ summary: 'Assign a representative to a department' })
  assignMember(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignDepartmentMemberDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.departmentsService.assignMember(id, dto, actor.id);
  }
}
