import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OpeningStage } from '@prisma/client';
import { IsBoolean, IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateOpeningEventDto {
  @ApiProperty({ enum: OpeningStage })
  @IsEnum(OpeningStage)
  stage!: OpeningStage;

  @ApiProperty({ example: '2027-03-01T10:00:00.000Z' })
  @IsDateString()
  scheduledAt!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  minutes?: string;
}

export class RecordBidOpeningDto {
  @ApiProperty()
  @IsUUID()
  bidId!: string;

  @ApiProperty({ example: 'RCPT-UNI/PROC/2027/0001-123' })
  @IsString()
  @IsNotEmpty()
  receiptNumber!: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  isPresent?: boolean;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;
}
