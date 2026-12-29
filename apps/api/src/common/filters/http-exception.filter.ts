import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { randomUUID } from 'crypto';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : null;

    let message = 'Internal server error';
    let code = 'INTERNAL_SERVER_ERROR';
    let details: unknown = undefined;

    if (typeof exceptionResponse === 'string') {
      message = exceptionResponse;
    } else if (exceptionResponse && typeof exceptionResponse === 'object') {
      const resp = exceptionResponse as Record<string, unknown>;
      message = Array.isArray(resp.message)
        ? resp.message.join('; ')
        : (resp.message as string) || message;
      code = (resp.error as string) || HttpStatus[status] || code;
      if (Array.isArray(resp.message)) {
        details = resp.message;
      }
    }

    const requestId =
      (request.headers['x-request-id'] as string) || randomUUID();

    response.status(status).json({
      error: {
        code: String(code).toUpperCase().replace(/\s+/g, '_'),
        message,
        statusCode: status,
        ...(details ? { details } : {}),
        requestId,
        timestamp: new Date().toISOString(),
      },
    });
  }
}
