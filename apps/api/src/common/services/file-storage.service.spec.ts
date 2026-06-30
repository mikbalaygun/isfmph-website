import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { FileStorageService } from './file-storage.service';
import { NotFoundException } from '@nestjs/common';
import * as fc from 'fast-check';

describe('FileStorageService', () => {
  let service: FileStorageService;

  const mockFile: Express.Multer.File = {
    fieldname: 'file',
    originalname: 'test-document.pdf',
    encoding: '7bit',
    mimetype: 'application/pdf',
    buffer: Buffer.from('test file content'),
    size: 1024,
    stream: null as any,
    destination: '',
    filename: '',
    path: '',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileStorageService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue: string) => {
              if (key === 'UPLOAD_STORAGE_PATH') {
                return './uploads/private/membership-applications';
              }
              return defaultValue;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<FileStorageService>(FileStorageService);
  });

  describe('service instantiation', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });

    it('should have storeFile method', () => {
      expect(service.storeFile).toBeDefined();
      expect(typeof service.storeFile).toBe('function');
    });

    it('should have getFileStream method', () => {
      expect(service.getFileStream).toBeDefined();
      expect(typeof service.getFileStream).toBe('function');
    });

    it('should have deleteFile method', () => {
      expect(service.deleteFile).toBeDefined();
      expect(typeof service.deleteFile).toBe('function');
    });

    it('should have generateFilename method', () => {
      expect(service.generateFilename).toBeDefined();
      expect(typeof service.generateFilename).toBe('function');
    });
  });

  describe('generateFilename', () => {
    it('should generate filename with UUID and preserve extension', () => {
      const filename = service.generateFilename('document.pdf');
      expect(filename).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.pdf$/);
    });

    it('should handle different file extensions', () => {
      const pdfFilename = service.generateFilename('file.pdf');
      const jpgFilename = service.generateFilename('image.jpg');
      const docxFilename = service.generateFilename('document.docx');

      expect(pdfFilename).toMatch(/\.pdf$/);
      expect(jpgFilename).toMatch(/\.jpg$/);
      expect(docxFilename).toMatch(/\.docx$/);
    });

    it('should convert extension to lowercase', () => {
      const filename = service.generateFilename('Document.PDF');
      expect(filename).toMatch(/\.pdf$/);
      expect(filename).not.toMatch(/\.PDF$/);
    });

    it('should generate unique filenames for same original name', () => {
      const filename1 = service.generateFilename('document.pdf');
      const filename2 = service.generateFilename('document.pdf');

      expect(filename1).not.toBe(filename2);
      expect(filename1).toMatch(/\.pdf$/);
      expect(filename2).toMatch(/\.pdf$/);
    });

    it('should handle files without extension', () => {
      const filename = service.generateFilename('document');
      expect(filename).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    });

    it('should handle multiple dots in filename', () => {
      const filename = service.generateFilename('my.document.v2.pdf');
      expect(filename).toMatch(/\.pdf$/);
      expect(filename).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.pdf$/);
    });
  });

  describe('getFileStream', () => {
    it('should throw NotFoundException if file does not exist', () => {
      const storagePath = 'private/membership-applications/nonexistent-file-12345.pdf';
      expect(() => service.getFileStream(storagePath)).toThrow(NotFoundException);
      expect(() => service.getFileStream(storagePath)).toThrow('File not found');
    });
  });

  describe('Property-Based Tests', () => {
    it('should generate unique storage paths for duplicate uploads', () => {
      fc.assert(
        fc.property(
          fc.tuple(
            fc.string({ minLength: 1, maxLength: 50, unit: fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f', '0', '1', '2', '3', '-', '_') }),
            fc.constantFrom('.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png')
          ).map(([name, ext]) => name + ext),
          (filename) => {
            const generatedFilenames = new Set<string>();
            const iterations = 10;

            for (let i = 0; i < iterations; i++) {
              const generated = service.generateFilename(filename);
              generatedFilenames.add(generated);
            }

            expect(generatedFilenames.size).toBe(iterations);

            const extension = filename.substring(filename.lastIndexOf('.')).toLowerCase();
            const pattern = '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}' + extension.replace('.', '\\.') + '$';
            const uuidV4Pattern = new RegExp(pattern);
            generatedFilenames.forEach(generated => {
              expect(generated).toMatch(uuidV4Pattern);
            });
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve file extensions while generating unique UUIDs', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.PDF', '.DOCX'),
          fc.string({ minLength: 1, maxLength: 30, unit: fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f', '0', '1', '2', '3', '-', '_', ' ') }),
          (extension, basename) => {
            const filename = basename + extension;
            const generated = service.generateFilename(filename);

            const expectedExt = extension.toLowerCase();
            expect(generated.endsWith(expectedExt)).toBe(true);

            const pattern = '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}' + expectedExt.replace('.', '\\.') + '$';
            const uuidV4Pattern = new RegExp(pattern);
            expect(generated).toMatch(uuidV4Pattern);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
