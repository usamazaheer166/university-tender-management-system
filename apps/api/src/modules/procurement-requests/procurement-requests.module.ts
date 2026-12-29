import { Module } from '@nestjs/common';
import { ProcurementRequestsController } from './procurement-requests.controller';
import { ProcurementRequestsService } from './procurement-requests.service';

@Module({
  controllers: [ProcurementRequestsController],
  providers: [ProcurementRequestsService],
  exports: [ProcurementRequestsService],
})
export class ProcurementRequestsModule {}
