import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ContractStatus } from '@prisma/client';
import { IsDateString, IsEnum, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class CreateContractDto {
  @ApiProperty()
  @IsUUID()
  tenderId!: string;

  @ApiProperty()
  @IsUUID()
  vendorId!: string;

  @ApiProperty({ example: 48500 })
  @IsNumber()
  @Min(0)
  amount!: number;

  @ApiProperty({ example: '2027-04-01T00:00:00.000Z' })
  @IsDateString()
  startDate!: string;

  @ApiProperty({ example: '2027-10-01T00:00:00.000Z' })
  @IsDateString()
  endDate!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  terms!: string;
}

export class UpdateContractDto {
  @ApiPropertyOptional({ enum: ContractStatus })
  @IsEnum(ContractStatus)
  @IsOptional()
  status?: ContractStatus;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  endDate?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  terms?: string;
}

export class CreateMilestoneDto {
  @ApiProperty({ example: 'Hardware Delivery Phase 1' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: '2027-05-15T00:00:00.000Z' })
  @IsDateString()
  dueDate!: string;

  @ApiPropertyOptional()
  @IsNumber()
  @Min(0)
  @IsOptional()
  paymentAmount?: number;
}

export class RecordDeliveryDto {
  @ApiProperty()
  @IsUUID()
  responsibleDepartmentId!: string;

  @ApiProperty({ example: 'ACCEPTED' })
  @IsString()
  @IsNotEmpty()
  acceptanceStatus!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;
}

export class PerformanceReviewDto {
  @ApiProperty({ minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  comments?: string;
}
