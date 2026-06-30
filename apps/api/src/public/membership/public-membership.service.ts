import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { FileUploadService } from '../../common/services/file-upload.service';
import { CreateMembershipApplicationDto } from './dto/create-membership-application.dto';
import { MembershipApplicationResponseDto } from '../../admin/membership-applications/dto/membership-application-response.dto';
import { FileMetadataDto } from '../../admin/membership-applications/dto/file-metadata.dto';

/** System user ID used for anonymous (unauthenticated) file uploads */
const SYSTEM_UPLOAD_USER_ID = '00000000-0000-0000-0000-000000000000';

@Injectable()
export class PublicMembershipService {
  private readonly logger = new Logger(PublicMembershipService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly fileUploadService: FileUploadService,
  ) {}

  async create(dto: CreateMembershipApplicationDto) {
    return this.prisma.membershipApplication.create({
      data: this.buildCreateData(dto),
    });
  }

  async createWithFiles(
    dto: CreateMembershipApplicationDto,
    files: Express.Multer.File[],
  ): Promise<MembershipApplicationResponseDto> {
    if (files.length > 0) {
      await this.fileUploadService.validateFiles(files);
    }

    const application = await this.prisma.membershipApplication.create({
      data: this.buildCreateData(dto),
    });

    let fileMetadata: FileMetadataDto[] = [];
    if (files.length > 0) {
      const uploadedFiles = await this.fileUploadService.uploadFiles(
        files,
        SYSTEM_UPLOAD_USER_ID,
        'MEMBERSHIP_APPLICATION',
        application.id,
      );

      fileMetadata = uploadedFiles.map((file) => ({
        id: file.id,
        originalName: file.originalName,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
        createdAt: file.createdAt,
      }));
    }

    return this.buildResponse(application, fileMetadata);
  }

  private buildCreateData(
    dto: CreateMembershipApplicationDto,
  ): Prisma.MembershipApplicationCreateInput {
    return {
      fullName: dto.fullName,
      email: dto.email,
      institution: dto.institution?.trim() ?? '',
      membershipType: dto.membershipType,
      identificationDocumentType: dto.identificationDocumentType,
      identificationDocumentNumber: dto.identificationDocumentNumber,
      address: dto.address,
      phoneNumber: dto.phoneNumber,
      profession: dto.profession,
      sourceOfFunds: dto.sourceOfFunds,
      interests: dto.interests ?? [],
      gdprConsent: dto.gdprConsent,
      status: 'PENDING',
      paymentStatus: 'UNPAID',
    };
  }

  private buildResponse(
    application: {
      id: string;
      fullName: string;
      email: string;
      institution: string;
      membershipType: string;
      identificationDocumentType: string | null;
      identificationDocumentNumber: string | null;
      address: string | null;
      phoneNumber: string | null;
      profession: string | null;
      sourceOfFunds: string | null;
      status: string;
      paymentStatus: string;
      paymentConfirmedById: string | null;
      paymentConfirmedAt: Date | null;
      paymentNote: string | null;
      gdprConsent: boolean;
      interests?: string[];
      reviewedById: string | null;
      reviewedAt: Date | null;
      reviewNote: string | null;
      createdAt: Date;
      updatedAt: Date;
    },
    files: FileMetadataDto[],
  ): MembershipApplicationResponseDto {
    const response = new MembershipApplicationResponseDto();
    response.id = application.id;
    response.fullName = application.fullName;
    response.email = application.email;
    response.institution = application.institution;
    response.membershipType = application.membershipType as any;
    response.identificationDocumentType =
      application.identificationDocumentType as any;
    response.identificationDocumentNumber =
      application.identificationDocumentNumber;
    response.address = application.address;
    response.phoneNumber = application.phoneNumber;
    response.profession = application.profession;
    response.sourceOfFunds = application.sourceOfFunds;
    response.status = application.status as any;
    response.paymentStatus = application.paymentStatus as any;
    response.paymentConfirmedById = application.paymentConfirmedById;
    response.paymentConfirmedAt = application.paymentConfirmedAt;
    response.paymentNote = application.paymentNote;
    response.gdprConsent = application.gdprConsent;
    response.interests = application.interests ?? [];
    response.reviewedById = application.reviewedById;
    response.reviewedAt = application.reviewedAt;
    response.reviewNote = application.reviewNote;
    response.createdAt = application.createdAt;
    response.updatedAt = application.updatedAt;
    response.files = files;
    response.fileCount = files.length;
    response.reviewer = null;
    response.paymentConfirmer = null;
    return response;
  }
}
