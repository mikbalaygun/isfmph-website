import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { ApiResponse, PaginationMeta } from '../interfaces/api-response.interface';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<ApiResponse<T>> {
    return next.handle().pipe(
      map((body) => {
        if (this.isEnveloped(body)) {
          const obj = body as Record<string, unknown>;
          return {
            success: true as const,
            data: obj['data'] as T,
            meta: (obj['meta'] as PaginationMeta) ?? null,
          };
        }

        return {
          success: true as const,
          data: body,
          meta: null,
        };
      }),
    );
  }

  private isEnveloped(body: unknown): boolean {
    return typeof body === 'object' && body !== null && 'data' in body && 'meta' in body;
  }
}
