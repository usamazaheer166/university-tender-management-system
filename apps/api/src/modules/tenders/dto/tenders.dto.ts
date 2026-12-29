import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EvaluationMethod } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class TenderItemDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  specifications?: string;

  @ApiProperty()
  @IsNumber()
  @Min(0.001)
  quantity!: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  unit!: string;
}

export class TenderRequirementDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  isMandatory?: boolean;
}

export class TenderEligibilityRuleDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  ruleCode!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  isMandatory?: boolean;
}

export class CreateTenderDto {
  @ApiProperty()
  @IsUUID()
  departmentId!: string;

  @ApiProperty()
  @IsUUID()
  categoryId!: string;

  @ApiProperty({ example: 'Laboratory Equipment Procurement' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({ example: 'GOODS' })
  @IsString()
  @IsNotEmpty()
  procurementType!: string;

  @ApiPropertyOptional({ enum: EvaluationMethod, default: EvaluationMethod.TWO_ENVELOPE })
  @IsEnum(EvaluationMethod)
  @IsOptional()
  evaluationMethod?: EvaluationMethod;

  @ApiProperty({ example: 50000 })
  @IsNumber()
  @Min(0)
  estimatedBudget!: number;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  clarificationDeadline?: string;

  @ApiProperty({ example: '2027-02-28T10:00:00.000Z' })
  @IsDateString()
  submissionDeadline!: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  openingAt?: string;

  @ApiPropertyOptional({ default: 90 })
  @IsInt()
  @Min(1)
  @IsOptional()
  validityDays?: number;

  @ApiPropertyOptional({ type: [TenderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TenderItemDto)
  @IsOptional()
  items?: TenderItemDto[];

  @ApiPropertyOptional({ type: [TenderRequirementDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TenderRequirementDto)
  @IsOptional()
  requirements?: TenderRequirementDto[];

  @ApiPropertyOptional({ type: [TenderEligibilityRuleDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TenderEligibilityRuleDto)
  @IsOptional()
  eligibilityRules?: TenderEligibilityRuleDto[];
}

export class UpdateTenderDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  title?: string;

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
  clarificationDeadline?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  submissionDeadline?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  openingAt?: string;
}

export class AmendTenderDto {
  @ApiProperty({ example: 'Clarified technical specification section 3.2' })
  @IsString()
  @IsNotEmpty()
  summary!: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  newDeadline?: string;
}

export class ExtendTenderDeadlineDto {
  @ApiProperty({ example: '2027-03-10T10:00:00.000Z' })
  @IsDateString()
  newDeadline!: string;

  @ApiProperty({ example: 'Extended by 10 days per vendor clarification requests' })
  @IsString()
  @IsNotEmpty()
  reason!: string;
}

export class TenderActionReasonDto {
  @ApiProperty({ example: 'Budget reallocated by university board' })
  @IsString()
  @IsNotEmpty()
  reason!: string;
}
