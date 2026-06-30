import { ConfigService } from '@nestjs/config';
import { FileUploadConfig, createMembershipApplicationMulterConfig } from './file-upload.config';
import { BadRequestException } from '@nestjs/common';

describe('FileUploadConfig', () => {
  let config: FileUploadConfig;
  let configService: ConfigService;

  beforeEach(() => {
    configService = new ConfigService({
      UPLOAD_MAX_FILE_SIZE: '10485760',
      UPLOAD_MAX_FILES_PER_APPLICATION: '5',
      UPLOAD_ALLOWED_MIME_TYPES: 'application/pdf,image/jpeg,image/png',
      UPLOAD_STORAGE_PATH: './uploads/private/membership-applications',
    });
    config = new FileUploadConfig(configService);
  });

  describe('configuration values', () => {
    it('should return correct max file size', () => {
      expect(config.maxFileSize).toBe(10485760);
    });

    it('should return correct max files per application', () => {
      expect(config.maxFilesPerApplication).toBe(5);
    });

    it('should return allowed MIME types as array', () => {
      expect(config.allowedMimeTypes).toEqual([
        'application/pdf',
        'image/jpeg',
        'image/png',
      ]);
    });

    it('should return correct storage path', () => {
      expect(config.storagePath).toBe('./uploads/private/membership-applications');
    });

    it('should return allowed extensions', () => {
      expect(config.allowedExtensions).toEqual([
        '.pdf',
        '.doc',
        '.docx',
        '.jpg',
        '.jpeg',
        '.png',
      ]);
    });

    it('should return executable extensions', () => {
      expect(config.executableExtensions).toContain('.exe');
      expect(config.executableExtensions).toContain('.sh');
      expect(config.executableExtensions).toContain('.bat');
    });
  });

  describe('createMembershipApplicationMulterConfig', () => {
    it('should create multer config with correct limits', () => {
      const multerConfig = createMembershipApplicationMulterConfig(config);

      expect(multerConfig.limits?.fileSize).toBe(10485760);
      expect(multerConfig.limits?.files).toBe(5);
    });

    it('should reject executable files', (done) => {
      const multerConfig = createMembershipApplicationMulterConfig(config);
      const mockFile = {
        originalname: 'malware.exe',
        mimetype: 'application/x-msdownload',
      } as Express.Multer.File;

      multerConfig.fileFilter!(
        {} as Express.Request,
        mockFile,
        (error, accept) => {
          expect(error).toBeInstanceOf(BadRequestException);
          expect(error?.message).toContain('executable content');
          expect(accept).toBe(false);
          done();
        },
      );
    });

    it('should reject unsupported file types', (done) => {
      const multerConfig = createMembershipApplicationMulterConfig(config);
      const mockFile = {
        originalname: 'document.zip',
        mimetype: 'application/zip',
      } as Express.Multer.File;

      multerConfig.fileFilter!(
        {} as Express.Request,
        mockFile,
        (error, accept) => {
          expect(error).toBeInstanceOf(BadRequestException);
          expect(error?.message).toContain('not supported');
          expect(accept).toBe(false);
          done();
        },
      );
    });

    it('should accept valid PDF files', (done) => {
      const multerConfig = createMembershipApplicationMulterConfig(config);
      const mockFile = {
        originalname: 'document.pdf',
        mimetype: 'application/pdf',
      } as Express.Multer.File;

      multerConfig.fileFilter!(
        {} as Express.Request,
        mockFile,
        (error, accept) => {
          expect(error).toBeNull();
          expect(accept).toBe(true);
          done();
        },
      );
    });

    it('should accept valid JPEG files', (done) => {
      const multerConfig = createMembershipApplicationMulterConfig(config);
      const mockFile = {
        originalname: 'photo.jpg',
        mimetype: 'image/jpeg',
      } as Express.Multer.File;

      multerConfig.fileFilter!(
        {} as Express.Request,
        mockFile,
        (error, accept) => {
          expect(error).toBeNull();
          expect(accept).toBe(true);
          done();
        },
      );
    });

    it('should reject files with MIME type mismatch', (done) => {
      const multerConfig = createMembershipApplicationMulterConfig(config);
      const mockFile = {
        originalname: 'document.pdf',
        mimetype: 'image/jpeg', // Wrong MIME type for PDF
      } as Express.Multer.File;

      multerConfig.fileFilter!(
        {} as Express.Request,
        mockFile,
        (error, accept) => {
          expect(error).toBeInstanceOf(BadRequestException);
          expect(accept).toBe(false);
          done();
        },
      );
    });
  });

  describe('default values', () => {
    it('should use defaults when env vars are not set', () => {
      const emptyConfigService = new ConfigService({});
      const defaultConfig = new FileUploadConfig(emptyConfigService);

      expect(defaultConfig.maxFileSize).toBe(10485760);
      expect(defaultConfig.maxFilesPerApplication).toBe(5);
      expect(defaultConfig.storagePath).toBe('./uploads/private/membership-applications');
    });
  });
});
