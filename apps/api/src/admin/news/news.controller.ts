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
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';

import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AdminNewsService } from './news.service';
import { CreateNewsDto } from './dto/create-news.dto';
import { UpdateNewsDto } from './dto/update-news.dto';
import { FilterNewsDto } from './dto/filter-news.dto';

interface AuthenticatedRequest extends Request {
  user: { userId: string; email: string; roles: string[] };
}

@ApiTags('Admin - News')
@ApiBearerAuth()
@Roles('ADMIN')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin/news')
export class AdminNewsController {
  constructor(private readonly newsService: AdminNewsService) {}

  @Get()
  @ApiOperation({ summary: 'List news articles with pagination, search and filters' })
  @ApiResponse({ status: 200, description: 'Paginated news list' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — requires ADMIN role' })
  async findAll(@Query() filterDto: FilterNewsDto) {
    return this.newsService.findAll(filterDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a news article by ID' })
  @ApiParam({ name: 'id', description: 'News article UUID' })
  @ApiResponse({ status: 200, description: 'News article details' })
  @ApiResponse({ status: 404, description: 'News article not found' })
  async findOne(@Param('id') id: string) {
    return this.newsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new news article' })
  @ApiResponse({ status: 201, description: 'News article created' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  async create(@Body() dto: CreateNewsDto, @Req() req: AuthenticatedRequest) {
    return this.newsService.create(dto, req.user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a news article' })
  @ApiParam({ name: 'id', description: 'News article UUID' })
  @ApiResponse({ status: 200, description: 'News article updated' })
  @ApiResponse({ status: 404, description: 'News article not found' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateNewsDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.newsService.update(id, dto, req.user.userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a news article' })
  @ApiParam({ name: 'id', description: 'News article UUID' })
  @ApiResponse({ status: 200, description: 'News article deleted' })
  @ApiResponse({ status: 404, description: 'News article not found' })
  async remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.newsService.remove(id, req.user.userId);
  }
}
