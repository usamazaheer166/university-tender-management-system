import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class ProcurementRequestItemDto {
  @ApiProperty({ example: 'High-Performance Workstations' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({ example: '64GB RAM, 2TB NVMe' })
  @IsString()
  @IsOptional()
  specifications?: string;

  @ApiProperty({ example: 10 })
  @IsNumber()
  @Min(0.001)
  quantity!: number;

  @ApiProperty({ example: 'units' })
  @IsString()
  @IsNotEmpty()
  unit!: string;

  @ApiProperty({ example: 2500.0 })
  @IsNumber()
  @Min(0)
  estimatedUnitCost!: number;
}

export class CreateProcurementRequestDto {
  @ApiProperty()
  @IsUUID()
  departmentId!: string;

  @ApiProperty({ example: 'Computer Lab Hardware Upgrade' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @ApiProperty({ example: 'Replace 6-year-old lab machines for AI coursework' })
  @IsString()
  @IsNotEmpty()
  justification!: string;

  @ApiProperty({ example: 'Detailed technical requirements for 10 workstations' })
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({ example: 25000.0 })
  @IsNumber()
  @Min(0)
  estimatedBudget!: number;

  @ApiProperty({ example: '2027-03-15T00:00:00.000Z' })
  @IsDateString()
  requiredByDate!: string;

  @ApiProperty({ type: [ProcurementRequestItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ProcurementRequestItemDto)
  items!: ProcurementRequestItemDto[];
}

export class UpdateProcurementRequestDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  justification?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @Min(0)
  @IsOptional()
  estimatedBudget?: number;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  requiredByDate?: string;

  @ApiPropertyOptional({ type: [ProcurementRequestItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProcurementRequestItemDto)
  @IsOptional()
  items?: ProcurementRequestItemDto[];
}

export class DecisionReasonDto {
  @ApiProperty({ example: 'Please clarify GPU memory specifications.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  reason!: string;
}

export class AddRequestCommentDto {
  @ApiProperty({ example: 'Updated specifications attached.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  comment!: string;
}

export class ConvertToTenderDto {
  @ApiProperty()
  @IsUUID()
  categoryId!: string;

  @ApiProperty({ example: 'GOODS' })
  @IsString()
  @IsNotEmpty()
  procurementType!: string;

  @ApiProperty({ example: '2027-02-28T10:00:00.000Z' })
  @IsDateString()
  submissionDeadline!: string;
}
