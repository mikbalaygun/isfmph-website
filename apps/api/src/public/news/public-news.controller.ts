import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PublicNewsService } from './public-news.service';

@ApiTags('Public - News')
@Controller('api/news')
export class PublicNewsController {
  constructor(private readonly publicNewsService: PublicNewsService) {}

  @Get()
  @ApiOperation({ summary: 'List published news articles' })
  @ApiResponse({ status: 200, description: 'Paginated published news list' })
  async findAll(@Query() pagination: PaginationDto) {
    return this.publicNewsService.findAll(pagination);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get a published news article by slug' })
  @ApiParam({ name: 'slug', description: 'News article slug' })
  @ApiResponse({ status: 200, description: 'Published news article details' })
  @ApiResponse({ status: 404, description: 'News article not found' })
  async findBySlug(@Param('slug') slug: string) {
    return this.publicNewsService.findBySlug(slug);
  }
}
