import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import {
  ConflictDeclarationDto,
  CreateCommitteeDto,
  CreateEvaluationCriterionDto,
  CreateRecommendationDto,
  SubmitBidEvaluationDto,
} from './dto/evaluations.dto';
import { EvaluationsService } from './evaluations.service';

@ApiTags('Evaluations & Committees')
@ApiBearerAuth()
@Controller()
export class EvaluationsController {
  constructor(private readonly service: EvaluationsService) {}

  @Get('committees')
  @Roles(
    RoleCode.PROCUREMENT_OFFICER,
    RoleCode.EVALUATION_MEMBER,
    RoleCode.APPROVER,
    RoleCode.SUPER_ADMIN,
  )
  @ApiOperation({ summary: 'List evaluation committees' })
  @ApiQuery({ name: 'tenderId', required: false })
  listCommittees(@Query('tenderId') tenderId?: string) {
    return this.service.listCommittees(tenderId);
  }

  @Post('tenders/:tenderId/committee')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create and assign an evaluation committee to a tender' })
  createCommittee(
    @Param('tenderId', ParseUUIDPipe) tenderId: string,
    @Body() dto: CreateCommitteeDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.createCommittee(tenderId, dto, actor.id);
  }

  @Post('committees/:id/conflict-declaration')
  @Roles(RoleCode.EVALUATION_MEMBER)
  @ApiOperation({ summary: 'Submit conflict-of-interest declaration' })
  declareConflict(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConflictDeclarationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.declareConflict(id, dto, user.id);
  }

  @Post('tenders/:tenderId/criteria')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Add an evaluation criterion to a tender' })
  addCriterion(
    @Param('tenderId', ParseUUIDPipe) tenderId: string,
    @Body() dto: CreateEvaluationCriterionDto,
  ) {
    return this.service.addCriterion(tenderId, dto);
  }

  @Post('bids/:bidId/evaluations')
  @Roles(RoleCode.EVALUATION_MEMBER)
  @ApiOperation({ summary: 'Score an assigned bid' })
  scoreBid(
    @Param('bidId', ParseUUIDPipe) bidId: string,
    @Body() dto: SubmitBidEvaluationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.scoreBid(bidId, dto, user.id);
  }

  @Post('evaluations/:id/finalize')
  @Roles(RoleCode.EVALUATION_MEMBER)
  @ApiOperation({ summary: 'Finalize and lock a bid evaluation' })
  finalize(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.finalizeEvaluation(id, user.id);
  }

  @Post('tenders/:tenderId/recommendation')
  @Roles(RoleCode.EVALUATION_MEMBER, RoleCode.PROCUREMENT_OFFICER)
  @ApiOperation({ summary: 'Submit committee award recommendation for approval' })
  recommend(
    @Param('tenderId', ParseUUIDPipe) tenderId: string,
    @Body() dto: CreateRecommendationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.createRecommendation(tenderId, dto, user.id);
  }
}
