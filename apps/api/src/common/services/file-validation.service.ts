import { Injectable, BadRequestException } from '@nestjs/common';
import { FileUploadConfig } from '../../config/file-upload.config';
import * as path from 'path';
import { promises as fs } from 'fs';

const PDF_SIGNATURE = '%PDF-';

@Injectable()
export class FileValidationService {
  constructor(private readonly config: FileUploadConfig) {}

  /**
   * Validates a single file against all security and business rules
   * @param file - The file to validate
   * @throws BadRequestException with specific error message if validation fails
   */
  async validateFile(file: Express.Multer.File): Promise<void> {
    // Validate file size
    if (file.size > this.config.maxFileSize) {
      throw new BadRequestException(
        `File '${file.originalname}' exceeds maximum size of 10MB`,
      );
    }

    // Get file extension
    const ext = path.extname(file.originalname).toLowerCase();

    // Check for executable extensions
    if (this.config.executableExtensions.includes(ext)) {
      throw new BadRequestException(
        `File '${file.originalname}' contains executable content and cannot be uploaded`,
      );
    }

    // Check if extension is allowed
    if (!this.config.allowedExtensions.includes(ext)) {
      throw new BadRequestException(
        `File type '${ext}' is not supported. Allowed types: PDF, DOC, DOCX, JPG, JPEG, PNG`,
      );
    }

    // Validate MIME type matches extension
    if (!this.validateMimeType(file)) {
      throw new BadRequestException(
        `File '${file.originalname}' has mismatched MIME type and extension`,
      );
    }

    // Check if MIME type is in allowed list
    if (!this.config.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `File type '${ext}' is not supported. Allowed types: PDF, DOC, DOCX, JPG, JPEG, PNG`,
      );
    }

    if (ext === '.pdf') {
      await this.validatePdfSignature(file);
    }
  }

  /**
   * Validates file count doesn't exceed limit
   * @param count - Number of files being uploaded
   * @param maxFiles - Maximum allowed files (defaults to config value)
   * @throws BadRequestException if count exceeds limit
   */
  validateFileCount(count: number, maxFiles?: number): void {
    const limit = maxFiles ?? this.config.maxFilesPerApplication;
    
    if (count > limit) {
      throw new BadRequestException(
        `Maximum ${limit} files allowed per application. Received ${count} files`,
      );
    }
  }

  /**
   * Verifies MIME type matches file extension
   * @param file - The file to validate
   * @returns true if MIME type matches extension, false otherwise
   */
  validateMimeType(file: Express.Multer.File): boolean {
    const ext = path.extname(file.originalname).toLowerCase();
    const expectedMimeTypes = this.config.extensionToMimeTypeMap[ext];
    
    if (!expectedMimeTypes) {
      return false;
    }
    
    return expectedMimeTypes.includes(file.mimetype);
  }

  /**
   * Validates the PDF file signature instead of trusting only extension/MIME.
   */
  async validatePdfSignature(file: Express.Multer.File): Promise<void> {
    const signature = await this.readFileSignature(file, PDF_SIGNATURE.length);

    if (signature !== PDF_SIGNATURE) {
      throw new BadRequestException(
        `File '${file.originalname}' is not a valid PDF document`,
      );
    }
  }

  private async readFileSignature(
    file: Express.Multer.File,
    length: number,
  ): Promise<string> {
    if (file.buffer?.length >= length) {
      return file.buffer.subarray(0, length).toString('latin1');
    }

    if (file.path) {
      const handle = await fs.open(file.path, 'r');
      try {
        const buffer = Buffer.alloc(length);
        const { bytesRead } = await handle.read(buffer, 0, length, 0);
        return buffer.subarray(0, bytesRead).toString('latin1');
      } finally {
        await handle.close();
      }
    }

    return '';
  }

  /**
   * Scans file for malicious content
   * @param filePath - Path to the file to scan
   * @returns true if file is clean, false if malware detected
   * 
   * Note: This is a stub implementation. In production, integrate with
   * a malware scanning service like ClamAV, VirusTotal API, or AWS GuardDuty.
   */
  async scanForMalware(filePath: string): Promise<boolean> {
    // Stub implementation - always returns true (clean)
    // TODO: Integrate with actual malware scanner
    // Example integration points:
    // - ClamAV: node-clam library
    // - VirusTotal API: virustotal-api-v3 library
    // - AWS GuardDuty: AWS SDK
    
    return true;
  }
}
