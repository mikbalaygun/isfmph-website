import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PublicGuidelinesService } from './public-guidelines.service';

@ApiTags('Public - Guidelines')
@Controller('api/guidelines')
export class PublicGuidelinesController {
  constructor(
    private readonly publicGuidelinesService: PublicGuidelinesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all guidelines' })
  @ApiResponse({ status: 200, description: 'Paginated guidelines list' })
  async findAll(@Query() pagination: PaginationDto) {
    return this.publicGuidelinesService.findAll(pagination);
  }

  @Get(':slug/pdf')
  @ApiOperation({ summary: 'Download the PDF attached to a guideline' })
  @ApiParam({ name: 'slug', description: 'Guideline slug' })
  @ApiResponse({ status: 200, description: 'PDF file stream' })
  @ApiResponse({ status: 404, description: 'Guideline or PDF not found' })
  async downloadPdf(@Param('slug') slug: string, @Res() res: Response) {
    const { stream, file } =
      await this.publicGuidelinesService.getPdfStream(slug);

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
  @ApiOperation({ summary: 'Get a guideline by slug' })
  @ApiParam({ name: 'slug', description: 'Guideline slug' })
  @ApiResponse({ status: 200, description: 'Guideline details' })
  @ApiResponse({ status: 404, description: 'Guideline not found' })
  async findBySlug(@Param('slug') slug: string) {
    return this.publicGuidelinesService.findBySlug(slug);
  }
}
