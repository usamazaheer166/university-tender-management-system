import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { DocumentsService } from './documents.service';
import { CompleteUploadDto, CreateUploadIntentDto } from './dto/documents.dto';

@ApiTags('Documents')
@ApiBearerAuth()
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload-intent')
  @ApiOperation({ summary: 'Request a presigned private upload URL' })
  createUploadIntent(
    @Body() dto: CreateUploadIntentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.documentsService.createUploadIntent(dto, user);
  }

  @Post('complete')
  @ApiOperation({ summary: 'Complete upload with checksum and signature verification' })
  completeUpload(
    @Body() dto: CompleteUploadDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.documentsService.completeUpload(dto, user);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Get short-lived signed download URL after RBAC check' })
  download(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.documentsService.getSignedDownloadUrl(id, user, req.ip);
  }
}
