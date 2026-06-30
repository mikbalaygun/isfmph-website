import {
  Body,
  Controller,
  InternalServerErrorException,
  Logger,
  Post,
  Req,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';

import { PublicMembershipService } from './public-membership.service';
import { CreateMembershipApplicationDto } from './dto/create-membership-application.dto';
import { MembershipApplicationResponseDto } from '../../admin/membership-applications/dto/membership-application-response.dto';
import { CORRELATION_ID_HEADER } from '../../common/middleware/correlation-id.middleware';

@ApiTags('Public - Membership Applications')
@Controller('api/membership-applications')
export class PublicMembershipController {
  private readonly logger = new Logger(PublicMembershipController.name);

  constructor(
    private readonly publicMembershipService: PublicMembershipService,
  ) {}

  @Post()
  @UseInterceptors(FilesInterceptor('files', 5))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Submit a new membership application with optional file uploads' })
  @ApiResponse({ status: 201, description: 'Application submitted with PENDING status', type: MembershipApplicationResponseDto })
  @ApiResponse({ status: 400, description: 'Validation error' })
  async create(
    @Body() dto: CreateMembershipApplicationDto,
    @UploadedFiles() files: Express.Multer.File[],
    @Req() req: Request,
  ): Promise<MembershipApplicationResponseDto> {
    const correlationId = req.headers[CORRELATION_ID_HEADER] as string;

    try {
      return await this.publicMembershipService.createWithFiles(dto, files ?? []);
    } catch (error) {
      // Re-throw known HTTP exceptions (BadRequest, etc.) as-is
      if (error instanceof InternalServerErrorException) {
        this.logger.error(
          `Application creation failed: ${(error as Error).message}`,
          { correlationId },
        );
        throw new InternalServerErrorException('File upload failed. Please try again.');
      }

      // For unexpected errors, log and return generic message
      if (!(error as any)?.getStatus) {
        this.logger.error(
          `Unexpected error during application creation: ${(error as Error).message}`,
          { correlationId },
        );
        throw new InternalServerErrorException('File upload failed. Please try again.');
      }

      throw error;
    }
  }
}
