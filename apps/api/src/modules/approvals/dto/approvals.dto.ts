import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';

export class ApprovalActionDto {
  @ApiProperty({ example: 'Evaluation report and budget verified.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  reason!: string;
}

export class CreateAwardDto {
  @ApiProperty()
  @IsUUID()
  winningVendorId!: string;

  @ApiProperty()
  @IsUUID()
  winningBidId!: string;

  @ApiProperty({ example: 48500.0 })
  @IsNumber()
  @Min(0)
  awardAmount!: number;

  @ApiProperty({ example: 'Best value for money and full technical compliance.' })
  @IsString()
  @IsNotEmpty()
  rationale!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  conditions?: string;
}
