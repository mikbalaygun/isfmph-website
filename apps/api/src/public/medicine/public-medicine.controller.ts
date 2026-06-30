import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PublicMedicineService } from './public-medicine.service';

@ApiTags('Public - Medicine')
@Controller('api/medicine')
export class PublicMedicineController {
  constructor(private readonly publicMedicineService: PublicMedicineService) {}

  @Get()
  @ApiOperation({ summary: 'List all medicine articles' })
  @ApiResponse({ status: 200, description: 'Paginated medicine articles list' })
  async findAll(@Query() pagination: PaginationDto) {
    return this.publicMedicineService.findAll(pagination);
  }

  @Get(':slug/pdf')
  @ApiOperation({ summary: 'Download the PDF attached to a medicine article' })
  @ApiParam({ name: 'slug', description: 'Medicine article slug' })
  @ApiResponse({ status: 200, description: 'PDF file stream' })
  @ApiResponse({ status: 404, description: 'Article or PDF not found' })
  async downloadPdf(@Param('slug') slug: string, @Res() res: Response) {
    const { stream, file } =
      await this.publicMedicineService.getPdfStream(slug);

    const safeName = encodeURIComponent(file.originalName);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', file.sizeBytes);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${file.originalName.replace(/"/g, '')}"; filename*=UTF-8''${safeName}`,
    );
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    stream.pipe(res);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get a medicine article by slug' })
  @ApiParam({ name: 'slug', description: 'Medicine article slug' })
  @ApiResponse({ status: 200, description: 'Medicine article details' })
  @ApiResponse({ status: 404, description: 'Medicine article not found' })
  async findBySlug(@Param('slug') slug: string) {
    return this.publicMedicineService.findBySlug(slug);
  }
}
