import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as fs from 'fs';
import * as path from 'path';

const UPLOAD_DIR = path.resolve('uploads');

function resolveStoragePath(storagePath: string): string {
  if (path.isAbsolute(storagePath)) return storagePath;
  return path.join(UPLOAD_DIR, storagePath);
}

@Injectable()
export class PublicFilesService {
  constructor(private readonly prisma: PrismaService) {}

  async serveImage(identifier: string) {
    // Try by ID first, then by storagePath (filename)
    let record = await this.prisma.uploadedFile.findUnique({
      where: { id: identifier },
    });

    if (!record) {
      record = await this.prisma.uploadedFile.findFirst({
        where: { storagePath: identifier },
      });
    }

    if (!record || !record.mimeType.startsWith('image/')) {
      throw new NotFoundException('File not found');
    }

    const absolutePath = resolveStoragePath(record.storagePath);
    if (!fs.existsSync(absolutePath)) {
      throw new NotFoundException('File not found on disk');
    }

    return record;
  }
}
