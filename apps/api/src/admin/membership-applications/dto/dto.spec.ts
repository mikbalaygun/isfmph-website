import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateMembershipApplicationDto } from './create-membership-application.dto';
import { MembershipApplicationResponseDto } from './membership-application-response.dto';
import { FileMetadataDto } from './file-metadata.dto';

describe('CreateMembershipApplicationDto', () => {
  function build(overrides: Record<string, unknown> = {}) {
    return plainToInstance(
      CreateMembershipApplicationDto,
      {
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        institution: 'MIT',
        membershipType: 'FULL',
        identificationDocumentType: 'PASSPORT',
        identificationDocumentNumber: 'A12345678',
        address: '123 Main St, Boston, USA',
        phoneNumber: '+15551234567',
        profession: 'Physician',
        sourceOfFunds: 'Salary',
        gdprConsent: true,
        ...overrides,
      },
      { enableImplicitConversion: true },
    );
  }

  it('should accept valid data with no errors', async () => {
    const dto = build();
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('should transform string "true" to boolean for gdprConsent', async () => {
    const dto = build({ gdprConsent: 'true' });
    expect(dto.gdprConsent).toBe(true);
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('should transform string "false" to boolean false and reject it', async () => {
    // Use enableImplicitConversion: false to test the @Transform decorator directly,
    // which is how multipart/form-data values arrive (as raw strings).
    const dto = plainToInstance(
      CreateMembershipApplicationDto,
      {
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        institution: 'MIT',
        membershipType: 'FULL',
        gdprConsent: 'false',
      },
      { enableImplicitConversion: false },
    );
    expect(dto.gdprConsent).toBe(false);
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'gdprConsent')).toBe(true);
  });

  it('should reject missing fullName', async () => {
    const dto = build({ fullName: '' });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'fullName')).toBe(true);
  });

  it('should reject invalid email', async () => {
    const dto = build({ email: 'not-an-email' });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'email')).toBe(true);
  });

  it('should reject invalid membershipType', async () => {
    const dto = build({ membershipType: 'INVALID' });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'membershipType')).toBe(true);
  });

  it('should trim whitespace from string fields', () => {
    const dto = build({
      fullName: '  Jane Doe  ',
      email: '  jane@example.com  ',
      institution: '  MIT  ',
    });
    expect(dto.fullName).toBe('Jane Doe');
    expect(dto.email).toBe('jane@example.com');
    expect(dto.institution).toBe('MIT');
  });
});

describe('MembershipApplicationResponseDto', () => {
  it('should instantiate with all fields including files array', () => {
    const data = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      institution: 'MIT',
      membershipType: 'FULL',
      status: 'PENDING',
      gdprConsent: true,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-02'),
      files: [],
      fileCount: 0,
    };

    const dto = plainToInstance(MembershipApplicationResponseDto, data);

    expect(dto.id).toBe(data.id);
    expect(dto.fullName).toBe(data.fullName);
    expect(dto.email).toBe(data.email);
    expect(dto.institution).toBe(data.institution);
    expect(dto.membershipType).toBe('FULL');
    expect(dto.status).toBe('PENDING');
    expect(dto.gdprConsent).toBe(true);
    expect(dto.files).toEqual([]);
    expect(dto.fileCount).toBe(0);
  });

  it('should include file metadata in files array', () => {
    const fileData = {
      id: 'file-uuid',
      originalName: 'resume.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 204800,
      createdAt: new Date('2024-01-01'),
    };

    const dto = plainToInstance(MembershipApplicationResponseDto, {
      id: 'app-uuid',
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      institution: 'MIT',
      membershipType: 'FULL',
      status: 'PENDING',
      gdprConsent: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      files: [fileData],
      fileCount: 1,
    });

    expect(dto.files).toHaveLength(1);
    expect(dto.files[0].originalName).toBe('resume.pdf');
    expect(dto.files[0].mimeType).toBe('application/pdf');
    expect(dto.fileCount).toBe(1);
  });
});

describe('FileMetadataDto', () => {
  it('should instantiate with all required fields', () => {
    const data = {
      id: 'file-uuid',
      originalName: 'diploma.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1048576,
      createdAt: new Date('2024-06-15'),
    };

    const dto = plainToInstance(FileMetadataDto, data);

    expect(dto.id).toBe(data.id);
    expect(dto.originalName).toBe('diploma.pdf');
    expect(dto.mimeType).toBe('application/pdf');
    expect(dto.sizeBytes).toBe(1048576);
    expect(dto.createdAt).toEqual(new Date('2024-06-15'));
  });
});
