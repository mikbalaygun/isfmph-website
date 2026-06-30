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
import { AdminMedicineService } from './medicine.service';
import { CreateMedicineDto } from './dto/create-medicine.dto';
import { UpdateMedicineDto } from './dto/update-medicine.dto';
import { FilterMedicineDto } from './dto/filter-medicine.dto';

interface AuthenticatedRequest extends Request {
  user: { userId: string; email: string; roles: string[] };
}

@ApiTags('Admin - Medicine')
@ApiBearerAuth()
@Roles('ADMIN')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin/medicine')
export class AdminMedicineController {
  constructor(private readonly medicineService: AdminMedicineService) {}

  @Get()
  @ApiOperation({ summary: 'List medicine articles with pagination' })
  @ApiResponse({ status: 200, description: 'Paginated medicine articles list' })
  async findAll(@Query() filterDto: FilterMedicineDto) {
    return this.medicineService.findAll(filterDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a medicine article by ID' })
  @ApiParam({ name: 'id', description: 'Medicine article UUID' })
  @ApiResponse({ status: 200, description: 'Medicine article details' })
  @ApiResponse({ status: 404, description: 'Medicine article not found' })
  async findOne(@Param('id') id: string) {
    return this.medicineService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new medicine article' })
  @ApiResponse({ status: 201, description: 'Medicine article created' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  async create(@Body() dto: CreateMedicineDto, @Req() req: AuthenticatedRequest) {
    return this.medicineService.create(dto, req.user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a medicine article' })
  @ApiParam({ name: 'id', description: 'Medicine article UUID' })
  @ApiResponse({ status: 200, description: 'Medicine article updated' })
  @ApiResponse({ status: 404, description: 'Medicine article not found' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateMedicineDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.medicineService.update(id, dto, req.user.userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a medicine article' })
  @ApiParam({ name: 'id', description: 'Medicine article UUID' })
  @ApiResponse({ status: 200, description: 'Medicine article deleted' })
  @ApiResponse({ status: 404, description: 'Medicine article not found' })
  async remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.medicineService.remove(id, req.user.userId);
  }

  @Post(':id/pdf')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 20 * 1024 * 1024 } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload or replace the PDF attached to a medicine article' })
  @ApiParam({ name: 'id', description: 'Medicine article UUID' })
  @ApiResponse({ status: 201, description: 'PDF uploaded' })
  @ApiResponse({ status: 400, description: 'Invalid file (PDF required)' })
  @ApiResponse({ status: 404, description: 'Medicine article not found' })
  async uploadPdf(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.medicineService.uploadPdf(id, file, req.user.userId);
  }

  @Delete(':id/pdf')
  @ApiOperation({ summary: 'Remove the PDF attached to a medicine article' })
  @ApiParam({ name: 'id', description: 'Medicine article UUID' })
  @ApiResponse({ status: 200, description: 'PDF removed' })
  @ApiResponse({ status: 404, description: 'Medicine article not found' })
  async removePdf(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.medicineService.removePdf(id, req.user.userId);
  }
}
