import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { BidOpeningService } from './bid-opening.service';
import { CreateOpeningEventDto, RecordBidOpeningDto } from './dto/bid-opening.dto';

@ApiTags('Bid Opening')
@ApiBearerAuth()
@Controller()
export class BidOpeningController {
  constructor(private readonly service: BidOpeningService) {}

  @Post('tenders/:tenderId/opening-events')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Start a technical or financial bid opening event' })
  createEvent(
    @Param('tenderId', ParseUUIDPipe) tenderId: string,
    @Body() dto: CreateOpeningEventDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.createEvent(tenderId, dto, actor.id);
  }

  @Get('tenders/:tenderId/opening-events')
  @Roles(
    RoleCode.PROCUREMENT_OFFICER,
    RoleCode.EVALUATION_MEMBER,
    RoleCode.APPROVER,
    RoleCode.SUPER_ADMIN,
  )
  @ApiOperation({ summary: 'List opening events and records for a tender' })
  findByTender(@Param('tenderId', ParseUUIDPipe) tenderId: string) {
    return this.service.findByTender(tenderId);
  }

  @Post('opening-events/:id/record')
  @Roles(RoleCode.PROCUREMENT_OFFICER, RoleCode.EVALUATION_MEMBER, RoleCode.SUPER_ADMIN)
  @ApiOperation({ summary: 'Record a bid at an opening event' })
  recordBid(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RecordBidOpeningDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.recordBid(id, dto, actor.id);
  }
}
