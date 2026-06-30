import { Controller, Get, HttpStatus, Logger, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('Health')
@SkipThrottle()
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({
    summary: 'Health check',
    description: 'Returns API and database connection status',
  })
  @ApiResponse({
    status: 200,
    description: 'API and database are healthy',
    schema: {
      example: { status: 'ok', database: 'ok', uptime: 12345.678 },
    },
  })
  @ApiResponse({
    status: 503,
    description: 'Database connection failed',
    schema: {
      example: { status: 'error', database: 'error', uptime: 12345.678 },
    },
  })
  async check(@Res() res: Response): Promise<void> {
    const uptime = process.uptime();

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      res.status(HttpStatus.OK).json({
        status: 'ok',
        database: 'ok',
        uptime,
      });
    } catch (error) {
      this.logger.error(
        'Database health check failed',
        error instanceof Error ? error.stack : error,
      );
      res.status(HttpStatus.SERVICE_UNAVAILABLE).json({
        status: 'error',
        database: 'error',
        uptime,
      });
    }
  }
}
