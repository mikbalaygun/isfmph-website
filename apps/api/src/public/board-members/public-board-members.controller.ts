import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PublicBoardMembersService } from './public-board-members.service';

@ApiTags('Public - Board Members')
@Controller('api/board-members')
export class PublicBoardMembersController {
  constructor(
    private readonly publicBoardMembersService: PublicBoardMembersService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List active board members sorted by display order' })
  @ApiResponse({ status: 200, description: 'Active board members list' })
  async findAll() {
    return this.publicBoardMembersService.findAll();
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get an active board member by slug' })
  @ApiParam({ name: 'slug', description: 'Board member slug' })
  @ApiResponse({ status: 200, description: 'Active board member details' })
  @ApiResponse({ status: 404, description: 'Board member not found' })
  async findBySlug(@Param('slug') slug: string) {
    return this.publicBoardMembersService.findBySlug(slug);
  }
}
