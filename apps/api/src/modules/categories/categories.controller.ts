import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { CategoriesService } from './categories.service';

class CreateCategoryDto {
  @ApiProperty({ example: 'CIVIL-WORKS' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  code!: string;

  @ApiProperty({ example: 'Civil & Construction Works' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;
}

class UpdateCategoryDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

@ApiTags('Categories')
@Controller('tender-categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List tender categories' })
  findAll() {
    return this.categoriesService.findAll();
  }

  @ApiBearerAuth()
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.PROCUREMENT_OFFICER)
  @Post()
  @ApiOperation({ summary: 'Create a tender category' })
  create(@Body() dto: CreateCategoryDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.categoriesService.create(dto, actor.id);
  }

  @ApiBearerAuth()
  @Roles(RoleCode.SUPER_ADMIN, RoleCode.PROCUREMENT_OFFICER)
  @Patch(':id')
  @ApiOperation({ summary: 'Update a tender category' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.categoriesService.update(id, dto, actor.id);
  }
}
