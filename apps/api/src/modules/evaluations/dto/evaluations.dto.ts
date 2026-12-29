import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CommitteeMemberRole, EvaluationCriterionStage } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateCommitteeMemberDto {
  @ApiProperty()
  @IsUUID()
  userId!: string;

  @ApiPropertyOptional({ enum: CommitteeMemberRole, default: CommitteeMemberRole.MEMBER })
  @IsEnum(CommitteeMemberRole)
  @IsOptional()
  memberRole?: CommitteeMemberRole;
}

export class CreateCommitteeDto {
  @ApiProperty({ example: 'IT Equipment Evaluation Committee' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ type: [CreateCommitteeMemberDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateCommitteeMemberDto)
  members!: CreateCommitteeMemberDto[];
}

export class ConflictDeclarationDto {
  @ApiProperty()
  @IsBoolean()
  hasConflict!: boolean;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  details?: string;
}

export class CreateEvaluationCriterionDto {
  @ApiProperty({ enum: EvaluationCriterionStage })
  @IsEnum(EvaluationCriterionStage)
  stage!: EvaluationCriterionStage;

  @ApiProperty({ example: 'Technical Compliance & Warranty' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  guidance?: string;

  @ApiProperty({ example: 40 })
  @IsNumber()
  @Min(0)
  weight!: number;

  @ApiProperty({ example: 100 })
  @IsNumber()
  @Min(1)
  maxScore!: number;

  @ApiPropertyOptional({ example: 60 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  passThreshold?: number;
}

export class CriterionScoreInputDto {
  @ApiProperty()
  @IsUUID()
  criterionId!: string;

  @ApiProperty({ example: 85 })
  @IsNumber()
  @Min(0)
  score!: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  comment?: string;
}

export class SubmitBidEvaluationDto {
  @ApiProperty()
  @IsUUID()
  committeeId!: string;

  @ApiProperty({ type: [CriterionScoreInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CriterionScoreInputDto)
  scores!: CriterionScoreInputDto[];

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  comment?: string;
}

export class CreateRecommendationDto {
  @ApiProperty()
  @IsUUID()
  committeeId!: string;

  @ApiProperty()
  @IsUUID()
  recommendedBidId!: string;

  @ApiProperty({ example: 'Highest combined technical and financial score.' })
  @IsString()
  @IsNotEmpty()
  rationale!: string;
}
