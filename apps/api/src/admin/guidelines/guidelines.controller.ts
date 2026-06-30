import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';

import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AdminGuidelinesService } from './guidelines.service';
import { CreateGuidelineDto } from './dto/create-guideline.dto';
import { UpdateGuidelineDto } from './dto/update-guideline.dto';
import { FilterGuidelineDto } from './dto/filter-guideline.dto';

interface AuthenticatedRequest extends Request {
  user: { userId: string; email: string; roles: string[] };
}

@ApiTags('Admin - Guidelines')
@ApiBearerAuth()
@Roles('ADMIN')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin/guidelines')
export class AdminGuidelinesController {
  constructor(private readonly guidelinesService: AdminGuidelinesService) {}

  @Get()
  @ApiOperation({ summary: 'List guidelines with pagination and category filter' })
  @ApiResponse({ status: 200, description: 'Paginated guidelines list' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — requires ADMIN role' })
  async findAll(@Query() filterDto: FilterGuidelineDto) {
    return this.guidelinesService.findAll(filterDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a guideline by ID' })
  @ApiParam({ name: 'id', description: 'Guideline UUID' })
  @ApiResponse({ status: 200, description: 'Guideline details' })
  @ApiResponse({ status: 404, description: 'Guideline not found' })
  async findOne(@Param('id') id: string) {
    return this.guidelinesService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new guideline' })
  @ApiResponse({ status: 201, description: 'Guideline created' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  async create(@Body() dto: CreateGuidelineDto, @Req() req: AuthenticatedRequest) {
    return this.guidelinesService.create(dto, req.user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a guideline' })
  @ApiParam({ name: 'id', description: 'Guideline UUID' })
  @ApiResponse({ status: 200, description: 'Guideline updated' })
  @ApiResponse({ status: 404, description: 'Guideline not found' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateGuidelineDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.guidelinesService.update(id, dto, req.user.userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a guideline' })
  @ApiParam({ name: 'id', description: 'Guideline UUID' })
  @ApiResponse({ status: 200, description: 'Guideline deleted' })
  @ApiResponse({ status: 404, description: 'Guideline not found' })
  async remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.guidelinesService.remove(id, req.user.userId);
  }

  @Post(':id/pdf')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 20 * 1024 * 1024 } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload or replace the PDF attached to a guideline' })
  @ApiParam({ name: 'id', description: 'Guideline UUID' })
  @ApiResponse({ status: 201, description: 'PDF uploaded' })
  @ApiResponse({ status: 400, description: 'Invalid file (PDF required)' })
  @ApiResponse({ status: 404, description: 'Guideline not found' })
  async uploadPdf(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.guidelinesService.uploadPdf(id, file, req.user.userId);
  }

  @Delete(':id/pdf')
  @ApiOperation({ summary: 'Remove the PDF attached to a guideline' })
  @ApiParam({ name: 'id', description: 'Guideline UUID' })
  @ApiResponse({ status: 200, description: 'PDF removed' })
  @ApiResponse({ status: 404, description: 'Guideline not found' })
  async removePdf(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.guidelinesService.removePdf(id, req.user.userId);
  }
}
