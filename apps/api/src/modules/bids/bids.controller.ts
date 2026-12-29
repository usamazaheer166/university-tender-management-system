import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { BidsService } from './bids.service';
import { UpdateBidDraftDto, WithdrawBidDto } from './dto/bids.dto';

@ApiTags('Bids')
@ApiBearerAuth()
@Controller()
export class BidsController {
  constructor(private readonly bidsService: BidsService) {}

  @Post('tenders/:tenderId/bids')
  @Roles(RoleCode.VENDOR)
  @ApiOperation({ summary: 'Start a draft bid for an open tender' })
  startBid(
    @Param('tenderId', ParseUUIDPipe) tenderId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bidsService.startBid(tenderId, user);
  }

  @Get('my/bids')
  @Roles(RoleCode.VENDOR)
  @ApiOperation({ summary: 'List authenticated vendor’s own bids' })
  findMyBids(@CurrentUser() user: AuthenticatedUser) {
    return this.bidsService.findMyBids(user);
  }

  @Get('bids/:id')
  @Roles(
    RoleCode.VENDOR,
    RoleCode.PROCUREMENT_OFFICER,
    RoleCode.EVALUATION_MEMBER,
    RoleCode.APPROVER,
    RoleCode.SUPER_ADMIN,
  )
  @ApiOperation({ summary: 'Get bid details (respecting confidentiality stages)' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bidsService.findOne(id, user);
  }

  @Patch('bids/:id/draft')
  @Roles(RoleCode.VENDOR)
  @ApiOperation({ summary: 'Save draft technical/financial bid changes' })
  updateDraft(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBidDraftDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bidsService.updateDraft(id, dto, user);
  }

  @Post('bids/:id/submit')
  @Roles(RoleCode.VENDOR)
  @ApiOperation({ summary: 'Submit bid and receive immutable timestamped receipt' })
  submit(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.bidsService.submit(id, user, req.ip);
  }

  @Post('bids/:id/withdraw')
  @Roles(RoleCode.VENDOR)
  @ApiOperation({ summary: 'Withdraw bid before tender deadline' })
  withdraw(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WithdrawBidDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bidsService.withdraw(id, dto, user);
  }
}
