import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EnvelopeType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class BidFinancialLineDto {
  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  tenderItemId?: string;

  @ApiProperty({ example: 1500.0 })
  @IsNumber()
  @Min(0)
  unitPrice!: number;

  @ApiProperty({ example: 10 })
  @IsNumber()
  @Min(0.001)
  quantity!: number;

  @ApiPropertyOptional({ example: 15 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  taxRate?: number;

  @ApiPropertyOptional({ example: '14 days' })
  @IsString()
  @IsOptional()
  deliveryTime?: string;

  @ApiPropertyOptional({ example: 'Net 30 days' })
  @IsString()
  @IsOptional()
  commercialTerms?: string;
}

export class BidDocumentAttachDto {
  @ApiProperty()
  @IsUUID()
  fileObjectId!: string;

  @ApiProperty({ enum: EnvelopeType })
  @IsEnum(EnvelopeType)
  envelopeType!: EnvelopeType;

  @ApiProperty({ example: 'TECHNICAL_PROPOSAL' })
  @IsString()
  @IsNotEmpty()
  documentType!: string;
}

export class UpdateBidDraftDto {
  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  eligibilityConfirmed?: boolean;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  proposalSummary?: string;

  @ApiPropertyOptional()
  @IsObject()
  @IsOptional()
  technicalResponses?: Record<string, unknown>;

  @ApiPropertyOptional({ type: [BidFinancialLineDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BidFinancialLineDto)
  @IsOptional()
  financialLines?: BidFinancialLineDto[];

  @ApiPropertyOptional({ type: [BidDocumentAttachDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BidDocumentAttachDto)
  @IsOptional()
  documents?: BidDocumentAttachDto[];
}

export class WithdrawBidDto {
  @ApiProperty({ example: 'Unable to meet revised delivery schedule' })
  @IsString()
  @IsNotEmpty()
  reason!: string;
}
