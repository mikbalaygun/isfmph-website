import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PublicProjectsService } from './public-projects.service';

@ApiTags('Public - Projects')
@Controller('api/projects')
export class PublicProjectsController {
  constructor(private readonly publicProjectsService: PublicProjectsService) {}

  @Get()
  @ApiOperation({ summary: 'List all projects' })
  @ApiResponse({ status: 200, description: 'Paginated projects list' })
  async findAll(@Query() pagination: PaginationDto) {
    return this.publicProjectsService.findAll(pagination);
  }

  @Get(':slug/pdf')
  @ApiOperation({ summary: 'Download the PDF attached to a project' })
  @ApiParam({ name: 'slug', description: 'Project slug' })
  @ApiResponse({ status: 200, description: 'PDF file stream' })
  @ApiResponse({ status: 404, description: 'Project or PDF not found' })
  async downloadPdf(@Param('slug') slug: string, @Res() res: Response) {
    const { stream, file } =
      await this.publicProjectsService.getPdfStream(slug);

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
  @ApiOperation({ summary: 'Get a project by slug' })
  @ApiParam({ name: 'slug', description: 'Project slug' })
  @ApiResponse({ status: 200, description: 'Project details' })
  @ApiResponse({ status: 404, description: 'Project not found' })
  async findBySlug(@Param('slug') slug: string) {
    return this.publicProjectsService.findBySlug(slug);
  }
}
