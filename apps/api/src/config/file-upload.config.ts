import { ConfigService } from '@nestjs/config';
import { BadRequestException } from '@nestjs/common';
import { diskStorage } from 'multer';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';
import * as fs from 'fs';

export class FileUploadConfig {
  constructor(private readonly configService: ConfigService) {}

  get maxFileSize(): number {
    const value = this.configService.get<string>('UPLOAD_MAX_FILE_SIZE', '10485760');
    return parseInt(value, 10);
  }

  get maxFilesPerApplication(): number {
    const value = this.configService.get<string>('UPLOAD_MAX_FILES_PER_APPLICATION', '5');
    return parseInt(value, 10);
  }

  get allowedMimeTypes(): string[] {
    const mimeTypes = this.configService.get<string>(
      'UPLOAD_ALLOWED_MIME_TYPES',
      'application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png',
    );
    return mimeTypes.split(',').map((type) => type.trim());
  }

  get storagePath(): string {
    return this.configService.get<string>(
      'UPLOAD_STORAGE_PATH',
      './uploads/private/membership-applications',
    );
  }

  get allowedExtensions(): string[] {
    return ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png'];
  }

  /**
   * Maps file extensions to their expected MIME types
   */
  get extensionToMimeTypeMap(): Record<string, string[]> {
    return {
      '.pdf': ['application/pdf'],
      '.doc': ['application/msword'],
      '.docx': [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ],
      '.jpg': ['image/jpeg'],
      '.jpeg': ['image/jpeg'],
      '.png': ['image/png'],
    };
  }

  /**
   * Executable file extensions that should be rejected
   */
  get executableExtensions(): string[] {
    return ['.exe', '.sh', '.bat', '.cmd', '.com', '.scr', '.js', '.vbs', '.ps1'];
  }
}

/**
 * Creates Multer configuration for membership application file uploads
 */
export function createMembershipApplicationMulterConfig(
  config: FileUploadConfig,
) {
  const uploadDir = path.resolve(config.storagePath);

  // Ensure upload directory exists
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  return {
    storage: diskStorage({
      destination: uploadDir,
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const filename = `${uuidv4()}${ext}`;
        cb(null, filename);
      },
    }),
    limits: {
      fileSize: config.maxFileSize,
      files: config.maxFilesPerApplication,
    },
    fileFilter: (
      _req: Express.Request,
      file: Express.Multer.File,
      cb: (error: Error | null, acceptFile: boolean) => void,
    ) => {
      const ext = path.extname(file.originalname).toLowerCase();

      // Check for executable extensions
      if (config.executableExtensions.includes(ext)) {
        return cb(
          new BadRequestException(
            `File '${file.originalname}' contains executable content and cannot be uploaded`,
          ),
          false,
        );
      }

      // Check if extension is allowed
      if (!config.allowedExtensions.includes(ext)) {
        return cb(
          new BadRequestException(
            `File type '${ext}' is not supported. Allowed types: PDF, DOC, DOCX, JPG, JPEG, PNG`,
          ),
          false,
        );
      }

      // Check if MIME type is allowed
      if (!config.allowedMimeTypes.includes(file.mimetype)) {
        return cb(
          new BadRequestException(
            `File type '${ext}' is not supported. Allowed types: PDF, DOC, DOCX, JPG, JPEG, PNG`,
          ),
          false,
        );
      }

      // Verify MIME type matches extension
      const expectedMimeTypes = config.extensionToMimeTypeMap[ext];
      if (expectedMimeTypes && !expectedMimeTypes.includes(file.mimetype)) {
        return cb(
          new BadRequestException(
            `File '${file.originalname}' has mismatched MIME type and extension`,
          ),
          false,
        );
      }

      cb(null, true);
    },
  };
}
