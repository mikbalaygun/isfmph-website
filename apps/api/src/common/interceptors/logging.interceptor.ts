import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { Request, Response } from 'express';
import { CORRELATION_ID_HEADER } from '../middleware/correlation-id.middleware';

/** Headers that must never appear in logs. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const PII_HEADERS = new Set(['authorization', 'cookie', 'set-cookie', 'x-refresh-token']);

const PII_BODY_FIELDS = new Set([
  'address',
  'documentNumber',
  'email',
  'fullName',
  'identificationDocumentNumber',
  'phone',
  'phoneNumber',
  'password',
  'token',
  'refreshToken',
  'accessToken',
  'passwordHash',
  'sourceOfFunds',
]);

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);
  private readonly includeRequestBody = process.env.NODE_ENV !== 'production';

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const startTime = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          this.logRequest(request, ctx.getResponse<Response>(), startTime);
        },
        error: () => {
          this.logRequest(request, ctx.getResponse<Response>(), startTime);
        },
      }),
    );
  }

  private logRequest(request: Request, response: Response, startTime: number): void {
    const duration = Date.now() - startTime;
    const correlationId = request.headers[CORRELATION_ID_HEADER] as string;

    this.logger.log(
      JSON.stringify({
        correlationId,
        method: request.method,
        path: request.originalUrl,
        statusCode: response.statusCode,
        duration: `${duration}ms`,
        body: this.includeRequestBody
          ? this.sanitizeBody(request.body as Record<string, unknown>)
          : undefined,
      }),
    );
  }

  private sanitizeBody(
    body: Record<string, unknown> | undefined,
  ): Record<string, unknown> | undefined {
    if (!body || typeof body !== 'object') return undefined;

    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(body)) {
      sanitized[key] = PII_BODY_FIELDS.has(key) ? '[REDACTED]' : value;
    }
    return sanitized;
  }
}
