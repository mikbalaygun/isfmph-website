import { Controller, Get, Param, Res } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import * as path from 'path';
import { PublicFilesService } from './public-files.service';

function resolveStoragePath(storagePath: string): string {
  if (path.isAbsolute(storagePath)) return storagePath;
  return path.join(path.resolve('uploads'), storagePath);
}

@ApiTags('Public - Files')
@Controller('api/files')
export class PublicFilesController {
  constructor(private readonly publicFilesService: PublicFilesService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Serve an image file (image/* MIME types only)' })
  @ApiParam({ name: 'id', description: 'Uploaded file UUID' })
  @ApiResponse({ status: 200, description: 'Image file stream' })
  @ApiResponse({ status: 404, description: 'File not found or not an image' })
  async serveImage(@Param('id') id: string, @Res() res: Response) {
    const record = await this.publicFilesService.serveImage(id);
    const absolutePath = resolveStoragePath(record.storagePath);

    res.setHeader('Content-Type', record.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.sendFile(absolutePath);
  }
}
