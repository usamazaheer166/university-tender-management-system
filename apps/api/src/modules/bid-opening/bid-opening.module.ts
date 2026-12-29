import { Module } from '@nestjs/common';
import { BidOpeningController } from './bid-opening.controller';
import { BidOpeningService } from './bid-opening.service';

@Module({
  controllers: [BidOpeningController],
  providers: [BidOpeningService],
  exports: [BidOpeningService],
})
export class BidOpeningModule {}
