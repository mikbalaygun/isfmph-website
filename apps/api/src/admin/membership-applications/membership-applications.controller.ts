import {
  Body,
  Controller,
  Get,
  Logger,
  Param,
  Patch,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request, Response } from 'express';

import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AdminMembershipApplicationsService } from './membership-applications.service';
import { FilterMembershipApplicationsDto } from './dto/filter-membership-applications.dto';
import { MembershipApplicationResponseDto } from './dto/membership-application-response.dto';
import { RejectApplicationDto } from './dto/reject-application.dto';
import { UpdatePaymentStatusDto } from './dto/update-payment-status.dto';

interface AuthenticatedRequest extends Request {
  user: { userId: string; email: string; roles: string[] };
}

@ApiTags('Admin - Membership Applications')
@ApiBearerAuth()
@Roles('ADMIN')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin/membership-applications')
export class AdminMembershipApplicationsController {
  private readonly logger = new Logger(AdminMembershipApplicationsController.name);

  constructor(
    private readonly membershipApplicationsService: AdminMembershipApplicationsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List membership applications with pagination and status filter' })
  @ApiResponse({ status: 200, description: 'Paginated membership applications list' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — requires ADMIN role' })
  async findAll(@Query() filterDto: FilterMembershipApplicationsDto) {
    return this.membershipApplicationsService.findAll(filterDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a membership application by ID with file metadata' })
  @ApiParam({ name: 'id', description: 'Membership application UUID' })
  @ApiResponse({ status: 200, description: 'Membership application details with associated files', type: MembershipApplicationResponseDto })
  @ApiResponse({ status: 404, description: 'Membership application not found' })
  async findOne(@Param('id') id: string): Promise<MembershipApplicationResponseDto> {
    return this.membershipApplicationsService.findOne(id);
  }

  @Get(':applicationId/files/:fileId')
  @Roles('ADMIN', 'REVIEWER')
  @ApiOperation({ summary: 'Download a file associated with a membership application' })
  @ApiParam({ name: 'applicationId', description: 'Membership application UUID' })
  @ApiParam({ name: 'fileId', description: 'Uploaded file UUID' })
  @ApiResponse({ status: 200, description: 'File stream' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — requires ADMIN or REVIEWER role' })
  @ApiResponse({ status: 404, description: 'Application or file not found' })
  async downloadFile(
    @Param('applicationId') applicationId: string,
    @Param('fileId') fileId: string,
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
  ): Promise<void> {
    this.logger.log(
      `File download requested: fileId=${fileId}, applicationId=${applicationId}, userId=${req.user.userId}`,
    );

    const { stream, file } =
      await this.membershipApplicationsService.getFileForDownload(
        applicationId,
        fileId,
        req.user.userId,
      );

    res.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': `attachment; filename="${file.originalName}"`,
    });

    stream.pipe(res);
  }

  @Patch(':id/approve')
  @ApiOperation({ summary: 'Approve a pending membership application' })
  @ApiParam({ name: 'id', description: 'Membership application UUID' })
  @ApiResponse({ status: 200, description: 'Application approved' })
  @ApiResponse({ status: 400, description: 'Application already processed' })
  @ApiResponse({ status: 404, description: 'Application not found' })
  async approve(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.membershipApplicationsService.approve(id, req.user.userId);
  }

  @Patch(':id/reject')
  @ApiOperation({ summary: 'Reject a pending membership application' })
  @ApiParam({ name: 'id', description: 'Membership application UUID' })
  @ApiResponse({ status: 200, description: 'Application rejected' })
  @ApiResponse({ status: 400, description: 'Application already processed' })
  @ApiResponse({ status: 404, description: 'Application not found' })
  async reject(
    @Param('id') id: string,
    @Body() dto: RejectApplicationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.membershipApplicationsService.reject(id, dto, req.user.userId);
  }

  @Patch(':id/payment-status')
  @ApiOperation({ summary: 'Update manual bank transfer payment status' })
  @ApiParam({ name: 'id', description: 'Membership application UUID' })
  @ApiResponse({ status: 200, description: 'Payment status updated' })
  @ApiResponse({ status: 400, description: 'Invalid payment transition' })
  @ApiResponse({ status: 404, description: 'Application not found' })
  async updatePaymentStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePaymentStatusDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.membershipApplicationsService.updatePaymentStatus(
      id,
      dto,
      req.user.userId,
    );
  }
}
