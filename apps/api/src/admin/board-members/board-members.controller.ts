import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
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
import { AdminBoardMembersService } from './board-members.service';
import { CreateBoardMemberDto } from './dto/create-board-member.dto';
import { UpdateBoardMemberDto } from './dto/update-board-member.dto';
import { ReorderBoardMembersDto } from './dto/reorder-board-members.dto';

interface AuthenticatedRequest extends Request {
  user: { userId: string; email: string; roles: string[] };
}

@ApiTags('Admin - Board Members')
@ApiBearerAuth()
@Roles('ADMIN')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin/board-members')
export class AdminBoardMembersController {
  constructor(private readonly boardMembersService: AdminBoardMembersService) {}

  @Get()
  @ApiOperation({ summary: 'List all board members ordered by displayOrder' })
  @ApiResponse({ status: 200, description: 'Board members list' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden — requires ADMIN role' })
  async findAll() {
    return this.boardMembersService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a board member by ID' })
  @ApiParam({ name: 'id', description: 'Board member UUID' })
  @ApiResponse({ status: 200, description: 'Board member details' })
  @ApiResponse({ status: 404, description: 'Board member not found' })
  async findOne(@Param('id') id: string) {
    return this.boardMembersService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new board member' })
  @ApiResponse({ status: 201, description: 'Board member created' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  async create(@Body() dto: CreateBoardMemberDto, @Req() req: AuthenticatedRequest) {
    return this.boardMembersService.create(dto, req.user.userId);
  }

  @Patch('reorder')
  @ApiOperation({ summary: 'Reorder board members display order' })
  @ApiResponse({ status: 200, description: 'Board members reordered' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  async reorder(@Body() dto: ReorderBoardMembersDto, @Req() req: AuthenticatedRequest) {
    return this.boardMembersService.reorder(dto, req.user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a board member' })
  @ApiParam({ name: 'id', description: 'Board member UUID' })
  @ApiResponse({ status: 200, description: 'Board member updated' })
  @ApiResponse({ status: 404, description: 'Board member not found' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateBoardMemberDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.boardMembersService.update(id, dto, req.user.userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a board member' })
  @ApiParam({ name: 'id', description: 'Board member UUID' })
  @ApiResponse({ status: 200, description: 'Board member deleted' })
  @ApiResponse({ status: 404, description: 'Board member not found' })
  async remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.boardMembersService.remove(id, req.user.userId);
  }
}
