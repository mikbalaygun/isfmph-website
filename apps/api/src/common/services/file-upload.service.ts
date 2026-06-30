import {
  Injectable,
  BadRequestException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { FileValidationService } from './file-validation.service';
import { FileStorageService } from './file-storage.service';
import { UploadedFile } from '@prisma/client';
import { ReadStream } from 'fs';

@Injectable()
export class FileUploadService {
  private readonly logger = new Logger(FileUploadService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly fileValidationService: FileValidationService,
    private readonly fileStorageService: FileStorageService,
  ) {}

  /**
   * Validates all files without storing them (early validation feedback).
   * Use this before creating any application data to ensure all files are valid.
   * @param files - Array of files to validate
   * @throws BadRequestException if any file fails validation
   */
  async validateFiles(files: Express.Multer.File[]): Promise<void> {
    this.fileValidationService.validateFileCount(files.length);

    for (const file of files) {
      await this.fileValidationService.validateFile(file);
    }
  }

  /**
   * Validates and stores multiple files with atomic transaction handling
   * @param files - Array of files to upload
   * @param uploadedById - ID of the user uploading the files
   * @param entityType - Type of entity the files are associated with (e.g., "MEMBERSHIP_APPLICATION")
   * @param entityId - ID of the entity the files are associated with
   * @returns Array of created UploadedFile database records
   * @throws BadRequestException if validation fails
   */
  async uploadFiles(
    files: Express.Multer.File[],
    uploadedById: string,
    entityType: string,
    entityId: string,
  ): Promise<UploadedFile[]> {
    // Validate file count
    this.fileValidationService.validateFileCount(files.length);

    // Validate all files before processing
    for (const file of files) {
      await this.fileValidationService.validateFile(file);
    }

    // Store files and create database records in a transaction
    const uploadedFiles = await this.prisma.$transaction(async (tx) => {
      const fileRecords: UploadedFile[] = [];

      for (const file of files) {
        // Scan for malware before storage
        const isClean = await this.fileValidationService.scanForMalware(
          file.path || file.originalname,
        );

        if (!isClean) {
          throw new BadRequestException(
            `File '${file.originalname}' failed security scan`,
          );
        }

        // Store file physically only after successful scan
        const storagePath = await this.fileStorageService.storeFile(file);

        // Create database record
        const fileRecord = await tx.uploadedFile.create({
          data: {
            originalName: file.originalname,
            storagePath,
            mimeType: file.mimetype,
            sizeBytes: file.size,
            entityType,
            entityId,
            uploadedById,
          },
        });

        fileRecords.push(fileRecord);
      }

      return fileRecords;
    });

    return uploadedFiles;
  }

  /**
   * Replaces current entity files only after the new file is stored.
   * This keeps the existing PDF available if the replacement upload fails.
   */
  async replaceSingleFileForEntity(
    file: Express.Multer.File,
    uploadedById: string,
    entityType: string,
    entityId: string,
  ): Promise<UploadedFile> {
    const existingFiles = await this.getFilesByEntity(entityType, entityId);
    const [uploadedFile] = await this.uploadFiles([
      file,
    ], uploadedById, entityType, entityId);

    const oldFiles = existingFiles.filter(
      (oldFile) => oldFile.id !== uploadedFile.id,
    );

    if (oldFiles.length > 0) {
      await this.prisma.uploadedFile.deleteMany({
        where: {
          id: { in: oldFiles.map((oldFile) => oldFile.id) },
          entityType,
          entityId,
        },
      });

      for (const oldFile of oldFiles) {
        try {
          await this.fileStorageService.deleteFile(oldFile.storagePath);
        } catch (error) {
          this.logger.warn(
            `Failed to delete replaced file ${oldFile.id}: ${(error as Error).message}`,
          );
        }
      }
    }

    return uploadedFile;
  }

  /**
   * Retrieves file metadata for an entity
   * @param entityType - Type of entity (e.g., "MEMBERSHIP_APPLICATION")
   * @param entityId - ID of the entity
   * @returns Array of UploadedFile records associated with the entity
   */
  async getFilesByEntity(
    entityType: string,
    entityId: string,
  ): Promise<UploadedFile[]> {
    return this.prisma.uploadedFile.findMany({
      where: {
        entityType,
        entityId,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  /**
   * Retrieves file stream for download
   * @param fileId - ID of the file to retrieve
   * @returns Object containing file stream and file metadata
   * @throws NotFoundException if file doesn't exist
   */
  async getFileStream(
    fileId: string,
  ): Promise<{ stream: ReadStream; file: UploadedFile }> {
    const file = await this.prisma.uploadedFile.findUnique({
      where: { id: fileId },
    });

    if (!file) {
      throw new NotFoundException(`File with ID ${fileId} not found`);
    }

    const stream = this.fileStorageService.getFileStream(file.storagePath);

    return { stream, file };
  }
}
