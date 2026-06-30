import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';
import * as path from 'path';
import { createReadStream, ReadStream } from 'fs';
import { promisify } from 'util';

const mkdir = promisify(fs.mkdir);
const unlink = promisify(fs.unlink);
const access = promisify(fs.access);
const writeFile = promisify(fs.writeFile);
const copyFile = promisify(fs.copyFile);

@Injectable()
export class FileStorageService {
  private readonly storagePath: string;
  private readonly uploadsRoot: string;

  constructor(private readonly configService: ConfigService) {
    this.storagePath = path.resolve(this.configService.get<string>(
      'UPLOAD_STORAGE_PATH',
      './uploads/private/membership-applications',
    ));
    this.uploadsRoot = path.resolve(
      this.configService.get<string>(
        'UPLOAD_ROOT_PATH',
        path.resolve(this.storagePath, '../..'),
      ),
    );
    this.ensureStorageDirectory();
  }

  /**
   * Stores file with randomized UUID filename
   * @param file - The file to store
   * @returns storage path relative to uploads directory
   * @throws InternalServerErrorException if storage fails
   */
  async storeFile(file: Express.Multer.File): Promise<string> {
    try {
      const filename = this.generateFilename(file.originalname);
      const fullPath = path.resolve(this.storagePath, filename);
      this.assertInsideUploadsRoot(fullPath);
      
      if (file.buffer) {
        await writeFile(fullPath, file.buffer);
      } else if (file.path) {
        await copyFile(file.path, fullPath);
      } else {
        throw new InternalServerErrorException(
          'File storage failed. Please try again.',
        );
      }
      
      // Return relative path from uploads directory
      return path.relative(this.uploadsRoot, fullPath);
    } catch (error) {
      throw new InternalServerErrorException(
        'File storage failed. Please try again.',
      );
    }
  }

  /**
   * Retrieves file stream for reading
   * @param storagePath - Relative storage path from uploads directory
   * @returns ReadStream for the file
   * @throws NotFoundException if file doesn't exist
   */
  getFileStream(storagePath: string): ReadStream {
    const fullPath = this.resolveStoragePath(storagePath);
    
    // Check if file exists synchronously before creating stream
    if (!fs.existsSync(fullPath)) {
      throw new NotFoundException('File not found');
    }
    
    return createReadStream(fullPath);
  }

  /**
   * Deletes file from storage
   * @param storagePath - Relative storage path from uploads directory
   * @throws InternalServerErrorException if deletion fails
   */
  async deleteFile(storagePath: string): Promise<void> {
    try {
      const fullPath = this.resolveStoragePath(storagePath);
      
      // Check if file exists before attempting deletion
      await access(fullPath, fs.constants.F_OK);
      
      await unlink(fullPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        // File doesn't exist, consider it already deleted
        return;
      }
      throw new InternalServerErrorException(
        'File deletion failed. Please try again.',
      );
    }
  }

  /**
   * Generates randomized filename using UUID v4
   * @param originalName - Original filename with extension
   * @returns UUID-based filename with original extension
   */
  generateFilename(originalName: string): string {
    const ext = path.extname(originalName).toLowerCase();
    return `${uuidv4()}${ext}`;
  }

  /**
   * Ensures storage directory exists, creates if not
   * @private
   */
  private ensureStorageDirectory(): void {
    const fullPath = path.resolve(this.storagePath);
    this.assertInsideUploadsRoot(fullPath);
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
    }
  }

  private resolveStoragePath(storagePath: string): string {
    const fullPath = path.resolve(this.uploadsRoot, storagePath);
    this.assertInsideUploadsRoot(fullPath);
    return fullPath;
  }

  private assertInsideUploadsRoot(fullPath: string): void {
    const relative = path.relative(this.uploadsRoot, fullPath);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new InternalServerErrorException(
        'File storage is not configured correctly.',
      );
    }
  }
}
