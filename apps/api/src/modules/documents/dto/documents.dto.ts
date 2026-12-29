import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FileAccessScope } from '@prisma/client';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateUploadIntentDto {
  @ApiProperty({ example: 'technical-proposal.pdf' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  fileName!: string;

  @ApiProperty({ example: 'application/pdf' })
  @IsString()
  @IsNotEmpty()
  mimeType!: string;

  @ApiProperty({ example: 524288 })
  @IsInt()
  @Min(1)
  @Max(10485760)
  sizeBytes!: number;

  @ApiPropertyOptional({ enum: FileAccessScope, default: FileAccessScope.AUTHENTICATED })
  @IsEnum(FileAccessScope)
  @IsOptional()
  accessScope?: FileAccessScope;
}

export class CompleteUploadDto {
  @ApiProperty()
  @IsUUID()
  fileObjectId!: string;

  @ApiProperty({ example: 'sha256-hex-checksum' })
  @IsString()
  @IsNotEmpty()
  checksum!: string;

  @ApiPropertyOptional({ description: 'Optional first 8 bytes hex for signature verification' })
  @IsString()
  @IsOptional()
  magicBytesHex?: string;
}
