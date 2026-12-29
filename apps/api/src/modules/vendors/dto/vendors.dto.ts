import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class UpdateVendorProfileDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(200)
  companyName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(300)
  address?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  contactName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  contactPhone?: string;
}

export class AddVendorDocumentDto {
  @ApiProperty()
  @IsUUID()
  fileObjectId!: string;

  @ApiProperty({ example: 'TAX_CLEARANCE_CERTIFICATE' })
  @IsString()
  @IsNotEmpty()
  documentType!: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  expiresAt?: string;
}

export class VendorDecisionDto {
  @ApiProperty({ example: 'All registration and tax documents verified.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  reason!: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  verificationExpiryAt?: string;
}
