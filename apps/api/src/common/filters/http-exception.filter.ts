import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { CORRELATION_ID_HEADER } from '../middleware/correlation-id.middleware';
import { ApiResponse } from '../interfaces/api-response.interface';

const STATUS_CODE_MAP: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'VALIDATION_ERROR',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.TOO_MANY_REQUESTS]: 'RATE_LIMIT',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'INTERNAL_ERROR',
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    const correlationId = request.headers[CORRELATION_ID_HEADER] as string;
    const errorCode = STATUS_CODE_MAP[status] ?? 'INTERNAL_ERROR';
    const message = this.extractMessage(exception);

    this.logger.error(
      JSON.stringify({
        correlationId,
        status,
        code: errorCode,
        message,
        path: request.url,
        method: request.method,
      }),
      exception instanceof Error ? exception.stack : undefined,
    );

    // Never leak internal error details (Prisma, stack messages, etc.) to clients.
    // Real message stays in the logs above; clients get a generic message for 5xx.
    const clientMessage =
      status >= HttpStatus.INTERNAL_SERVER_ERROR ? 'Internal server error' : message;

    const body: ApiResponse<null> = {
      success: false,
      error: {
        code: errorCode,
        message: clientMessage,
      },
    };

    response.status(status).json(body);
  }

  private extractMessage(exception: unknown): string {
    if (exception instanceof HttpException) {
      const res = exception.getResponse();
      if (typeof res === 'string') return res;
      if (typeof res === 'object' && res !== null) {
        const obj = res as Record<string, unknown>;
        if (Array.isArray(obj['message'])) {
          return (obj['message'] as string[]).join('; ');
        }
        if (typeof obj['message'] === 'string') {
          return obj['message'];
        }
      }
    }
    if (exception instanceof Error) return exception.message;
    return 'Internal server error';
  }
}
