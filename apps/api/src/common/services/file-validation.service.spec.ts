import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import * as fc from 'fast-check';
import { FileValidationService } from './file-validation.service';
import { FileUploadConfig } from '../../config/file-upload.config';

describe('FileValidationService', () => {
  let service: FileValidationService;

  const createMockFile = (
    originalname: string,
    mimetype: string,
    size: number,
  ): Express.Multer.File => {
    const buffer = Buffer.alloc(size);
    if (originalname.toLowerCase().endsWith('.pdf') && size >= 5) {
      buffer.write('%PDF-', 0, 'latin1');
    }

    return {
      fieldname: 'files',
      originalname,
      encoding: '7bit',
      mimetype,
      size,
      buffer,
      stream: null as any,
      destination: '',
      filename: '',
      path: '',
    };
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileValidationService,
        {
          provide: FileUploadConfig,
          useValue: {
            maxFileSize: 10485760, // 10MB
            maxFilesPerApplication: 5,
            allowedMimeTypes: [
              'application/pdf',
              'application/msword',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
              'image/jpeg',
              'image/png',
            ],
            allowedExtensions: ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png'],
            executableExtensions: ['.exe', '.sh', '.bat', '.cmd', '.com', '.scr', '.js', '.vbs', '.ps1'],
            extensionToMimeTypeMap: {
              '.pdf': ['application/pdf'],
              '.doc': ['application/msword'],
              '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
              '.jpg': ['image/jpeg'],
              '.jpeg': ['image/jpeg'],
              '.png': ['image/png'],
            },
          },
        },
      ],
    }).compile();

    service = module.get<FileValidationService>(FileValidationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateFile', () => {
    describe('valid file types', () => {
      it('should accept valid PDF file', async () => {
        const file = createMockFile('document.pdf', 'application/pdf', 1000000);
        await expect(service.validateFile(file)).resolves.not.toThrow();
      });

      it('should accept valid DOC file', async () => {
        const file = createMockFile('document.doc', 'application/msword', 1000000);
        await expect(service.validateFile(file)).resolves.not.toThrow();
      });

      it('should accept valid DOCX file', async () => {
        const file = createMockFile(
          'document.docx',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          1000000,
        );
        await expect(service.validateFile(file)).resolves.not.toThrow();
      });

      it('should accept valid JPG file', async () => {
        const file = createMockFile('photo.jpg', 'image/jpeg', 1000000);
        await expect(service.validateFile(file)).resolves.not.toThrow();
      });

      it('should accept valid JPEG file', async () => {
        const file = createMockFile('photo.jpeg', 'image/jpeg', 1000000);
        await expect(service.validateFile(file)).resolves.not.toThrow();
      });

      it('should accept valid PNG file', async () => {
        const file = createMockFile('image.png', 'image/png', 1000000);
        await expect(service.validateFile(file)).resolves.not.toThrow();
      });
    });

    describe('file size validation', () => {
      it('should accept file exactly at 10MB limit', async () => {
        const file = createMockFile('document.pdf', 'application/pdf', 10485760);
        await expect(service.validateFile(file)).resolves.not.toThrow();
      });

      it('should reject file exceeding 10MB limit', async () => {
        const file = createMockFile('large.pdf', 'application/pdf', 10485761);
        await expect(service.validateFile(file)).rejects.toThrow(BadRequestException);
        await expect(service.validateFile(file)).rejects.toThrow(
          "File 'large.pdf' exceeds maximum size of 10MB",
        );
      });

      it('should reject file significantly over limit', async () => {
        const file = createMockFile('huge.pdf', 'application/pdf', 50000000);
        await expect(service.validateFile(file)).rejects.toThrow(
          "File 'huge.pdf' exceeds maximum size of 10MB",
        );
      });
    });

    describe('executable content detection', () => {
      it('should reject .exe files', async () => {
        const file = createMockFile('malware.exe', 'application/x-msdownload', 1000);
        await expect(service.validateFile(file)).rejects.toThrow(BadRequestException);
        await expect(service.validateFile(file)).rejects.toThrow(
          "File 'malware.exe' contains executable content and cannot be uploaded",
        );
      });

      it('should reject .sh files', async () => {
        const file = createMockFile('script.sh', 'application/x-sh', 1000);
        await expect(service.validateFile(file)).rejects.toThrow(
          "File 'script.sh' contains executable content and cannot be uploaded",
        );
      });

      it('should reject .bat files', async () => {
        const file = createMockFile('script.bat', 'application/x-bat', 1000);
        await expect(service.validateFile(file)).rejects.toThrow(
          "File 'script.bat' contains executable content and cannot be uploaded",
        );
      });

      it('should reject .cmd files', async () => {
        const file = createMockFile('script.cmd', 'application/x-cmd', 1000);
        await expect(service.validateFile(file)).rejects.toThrow(
          "File 'script.cmd' contains executable content and cannot be uploaded",
        );
      });

      it('should reject .com files', async () => {
        const file = createMockFile('program.com', 'application/x-com', 1000);
        await expect(service.validateFile(file)).rejects.toThrow(
          "File 'program.com' contains executable content and cannot be uploaded",
        );
      });

      it('should reject .scr files', async () => {
        const file = createMockFile('screensaver.scr', 'application/x-scr', 1000);
        await expect(service.validateFile(file)).rejects.toThrow(
          "File 'screensaver.scr' contains executable content and cannot be uploaded",
        );
      });
    });

    describe('invalid file types', () => {
      it('should reject .zip files', async () => {
        const file = createMockFile('archive.zip', 'application/zip', 1000);
        await expect(service.validateFile(file)).rejects.toThrow(BadRequestException);
        await expect(service.validateFile(file)).rejects.toThrow(
          "File type '.zip' is not supported. Allowed types: PDF, DOC, DOCX, JPG, JPEG, PNG",
        );
      });

      it('should reject .txt files', async () => {
        const file = createMockFile('readme.txt', 'text/plain', 1000);
        await expect(service.validateFile(file)).rejects.toThrow(
          "File type '.txt' is not supported",
        );
      });

      it('should reject .mp4 files', async () => {
        const file = createMockFile('video.mp4', 'video/mp4', 1000);
        await expect(service.validateFile(file)).rejects.toThrow(
          "File type '.mp4' is not supported",
        );
      });
    });

    describe('MIME type validation', () => {
      it('should reject file with mismatched MIME type and extension', async () => {
        const file = createMockFile('document.pdf', 'image/jpeg', 1000);
        await expect(service.validateFile(file)).rejects.toThrow(BadRequestException);
        await expect(service.validateFile(file)).rejects.toThrow(
          "File 'document.pdf' has mismatched MIME type and extension",
        );
      });

      it('should reject JPG file with PDF MIME type', async () => {
        const file = createMockFile('photo.jpg', 'application/pdf', 1000);
        await expect(service.validateFile(file)).rejects.toThrow(
          "File 'photo.jpg' has mismatched MIME type and extension",
        );
      });

      it('should reject DOCX file with wrong MIME type', async () => {
        const file = createMockFile('document.docx', 'application/msword', 1000);
        await expect(service.validateFile(file)).rejects.toThrow(
          "File 'document.docx' has mismatched MIME type and extension",
        );
      });

      it('should reject PDF files without a valid PDF signature', async () => {
        const file = createMockFile('document.pdf', 'application/pdf', 1000);
        file.buffer = Buffer.from('not-a-pdf-document');

        await expect(service.validateFile(file)).rejects.toThrow(
          "File 'document.pdf' is not a valid PDF document",
        );
      });
    });
  });

  describe('validateFileCount', () => {
    it('should accept 0 files', () => {
      expect(() => service.validateFileCount(0)).not.toThrow();
    });

    it('should accept 1 file', () => {
      expect(() => service.validateFileCount(1)).not.toThrow();
    });

    it('should accept exactly 5 files', () => {
      expect(() => service.validateFileCount(5)).not.toThrow();
    });

    it('should reject 6 files', () => {
      expect(() => service.validateFileCount(6)).toThrow(BadRequestException);
      expect(() => service.validateFileCount(6)).toThrow(
        'Maximum 5 files allowed per application. Received 6 files',
      );
    });

    it('should reject 10 files', () => {
      expect(() => service.validateFileCount(10)).toThrow(
        'Maximum 5 files allowed per application. Received 10 files',
      );
    });

    it('should use custom max files limit when provided', () => {
      expect(() => service.validateFileCount(3, 2)).toThrow(BadRequestException);
      expect(() => service.validateFileCount(3, 2)).toThrow(
        'Maximum 2 files allowed per application. Received 3 files',
      );
    });

    it('should accept files within custom limit', () => {
      expect(() => service.validateFileCount(2, 3)).not.toThrow();
    });
  });

  describe('validateMimeType', () => {
    it('should return true for valid PDF MIME type', () => {
      const file = createMockFile('document.pdf', 'application/pdf', 1000);
      expect(service.validateMimeType(file)).toBe(true);
    });

    it('should return true for valid JPEG MIME type with .jpg extension', () => {
      const file = createMockFile('photo.jpg', 'image/jpeg', 1000);
      expect(service.validateMimeType(file)).toBe(true);
    });

    it('should return true for valid JPEG MIME type with .jpeg extension', () => {
      const file = createMockFile('photo.jpeg', 'image/jpeg', 1000);
      expect(service.validateMimeType(file)).toBe(true);
    });

    it('should return false for mismatched MIME type', () => {
      const file = createMockFile('document.pdf', 'image/jpeg', 1000);
      expect(service.validateMimeType(file)).toBe(false);
    });

    it('should return false for unknown extension', () => {
      const file = createMockFile('file.xyz', 'application/octet-stream', 1000);
      expect(service.validateMimeType(file)).toBe(false);
    });

    it('should return false for executable with wrong MIME', () => {
      const file = createMockFile('malware.exe', 'application/pdf', 1000);
      expect(service.validateMimeType(file)).toBe(false);
    });
  });

  describe('scanForMalware', () => {
    it('should return true for stub implementation', async () => {
      const result = await service.scanForMalware('/path/to/file.pdf');
      expect(result).toBe(true);
    });

    it('should handle any file path', async () => {
      const result = await service.scanForMalware('/uploads/test-file.docx');
      expect(result).toBe(true);
    });
  });

  describe('Property-Based Tests', () => {
    /**
     * **Validates: Requirements 1.3**
     * Property 2: File size rejection
     * For any file with size greater than 10MB, the file validator should reject the file and prevent storage.
     */
    it('should reject all files exceeding 10MB', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 10485761, max: 50000000 }), // sizes > 10MB (10485760 bytes)
          fc.constantFrom('document.pdf', 'resume.docx', 'photo.jpg', 'image.png', 'file.doc', 'picture.jpeg'),
          fc.constantFrom(
            'application/pdf',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'image/jpeg',
            'image/png',
            'application/msword',
          ),
          async (fileSize, filename, mimetype) => {
            const mockFile = createMockFile(filename, mimetype, fileSize);
            
            await expect(service.validateFile(mockFile)).rejects.toThrow(BadRequestException);
            await expect(service.validateFile(mockFile)).rejects.toThrow(/exceeds maximum size of 10MB/);
          },
        ),
        { numRuns: 100 },
      );
    });

    /**
     * **Validates: Requirements 2.1**
     * Property 4: MIME type verification
     * For any uploaded file, if the MIME type does not match the file extension, the file validator should reject the file.
     */
    it('should reject all files with mismatched MIME type and extension', async () => {
      // Define valid extension-MIME type pairs
      const validPairs = [
        { ext: '.pdf', mime: 'application/pdf' },
        { ext: '.doc', mime: 'application/msword' },
        { ext: '.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
        { ext: '.jpg', mime: 'image/jpeg' },
        { ext: '.jpeg', mime: 'image/jpeg' },
        { ext: '.png', mime: 'image/png' },
      ];

      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 0, max: validPairs.length - 1 }), // index for extension
          fc.integer({ min: 0, max: validPairs.length - 1 }), // index for MIME type
          fc.integer({ min: 1, max: 10485760 }), // valid file size
          async (extIndex, mimeIndex, fileSize) => {
            // Skip if extension and MIME type match
            if (extIndex === mimeIndex || 
                (validPairs[extIndex].ext === '.jpg' && validPairs[mimeIndex].ext === '.jpeg') ||
                (validPairs[extIndex].ext === '.jpeg' && validPairs[mimeIndex].ext === '.jpg')) {
              return;
            }

            const extension = validPairs[extIndex].ext;
            const mimetype = validPairs[mimeIndex].mime;
            const filename = `testfile${extension}`;

            const mockFile = createMockFile(filename, mimetype, fileSize);
            
            await expect(service.validateFile(mockFile)).rejects.toThrow(BadRequestException);
            await expect(service.validateFile(mockFile)).rejects.toThrow(/mismatched MIME type and extension/);
          },
        ),
        { numRuns: 100 },
      );
    });

    /**
     * **Validates: Requirements 2.4**
     * Property 6: Executable content rejection
     * For any file containing executable content or having executable extensions (.exe, .sh, .bat, .cmd, .com, .scr),
     * the file validator should reject the upload.
     */
    it('should reject all files with executable extensions', async () => {
      const executableExtensions = ['.exe', '.sh', '.bat', '.cmd', '.com', '.scr', '.js', '.vbs', '.ps1'];
      
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom(...executableExtensions),
          fc.string({ minLength: 1, maxLength: 20 })
            .filter(s => !s.includes('.') && !s.includes('/') && !s.includes('\\') && !s.includes(':')), // base filename without special chars
          fc.constantFrom(
            'application/x-msdownload',
            'application/x-sh',
            'application/x-bat',
            'application/x-cmd',
            'application/x-com',
            'application/x-scr',
            'application/javascript',
            'text/vbscript',
            'application/x-powershell',
            'application/octet-stream',
          ),
          fc.integer({ min: 1, max: 10485760 }), // valid file size
          async (extension, basename, mimetype, fileSize) => {
            const filename = `${basename}${extension}`;
            const mockFile = createMockFile(filename, mimetype, fileSize);
            
            await expect(service.validateFile(mockFile)).rejects.toThrow(BadRequestException);
            await expect(service.validateFile(mockFile)).rejects.toThrow(/contains executable content and cannot be uploaded/);
          },
        ),
        { numRuns: 100 },
      );
    });

    /**
     * **Validates: Requirements 2.6, 7.3**
     * Property 8: Maximum file count enforcement
     * For any membership application submission, if the number of files exceeds 5, the system should reject
     * the entire submission with an error message specifying the maximum allowed count.
     */
    it('should reject file counts exceeding the maximum limit', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 6, max: 100 }), // file counts exceeding the limit of 5
          async (fileCount) => {
            expect(() => service.validateFileCount(fileCount)).toThrow(BadRequestException);
            expect(() => service.validateFileCount(fileCount)).toThrow(
              `Maximum 5 files allowed per application. Received ${fileCount} files`,
            );
          },
        ),
        { numRuns: 100 },
      );
    });
  });
});
