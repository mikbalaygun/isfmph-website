import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ApplicationStatus,
  IdentificationDocumentType,
  MembershipPaymentStatus,
  MembershipType,
} from '@prisma/client';
import { FileMetadataDto } from './file-metadata.dto';

class ApplicationActorSummaryDto {
  @ApiProperty()
  fullName!: string;
}

export class MembershipApplicationResponseDto {
  @ApiProperty({ description: 'Unique application identifier' })
  id!: string;

  @ApiProperty({ description: 'Full name of the applicant' })
  fullName!: string;

  @ApiProperty({ description: 'Email address of the applicant' })
  email!: string;

  @ApiProperty({ description: 'Institution or organization name' })
  institution!: string;

  @ApiProperty({ description: 'Membership type', enum: MembershipType })
  membershipType!: MembershipType;

  @ApiPropertyOptional({
    description: 'Identification document type',
    enum: IdentificationDocumentType,
  })
  identificationDocumentType!: IdentificationDocumentType | null;

  @ApiPropertyOptional({ description: 'Identification document number' })
  identificationDocumentNumber!: string | null;

  @ApiPropertyOptional({ description: 'Full contact address' })
  address!: string | null;

  @ApiPropertyOptional({ description: 'Telephone number' })
  phoneNumber!: string | null;

  @ApiPropertyOptional({ description: 'Declared profession or job title' })
  profession!: string | null;

  @ApiPropertyOptional({
    description: 'Declared source of funds for the membership fee payment',
  })
  sourceOfFunds!: string | null;

  @ApiProperty({ description: 'Application status', enum: ApplicationStatus })
  status!: ApplicationStatus;

  @ApiProperty({
    description: 'Payment status for the manual bank transfer flow',
    enum: MembershipPaymentStatus,
  })
  paymentStatus!: MembershipPaymentStatus;

  @ApiPropertyOptional({ description: 'User who confirmed the payment' })
  paymentConfirmedById!: string | null;

  @ApiPropertyOptional({ description: 'Timestamp when payment was confirmed' })
  paymentConfirmedAt!: Date | null;

  @ApiPropertyOptional({ description: 'Optional note attached to payment tracking' })
  paymentNote!: string | null;

  @ApiProperty({ description: 'Whether the applicant gave GDPR consent' })
  gdprConsent!: boolean;

  @ApiProperty({ description: 'Areas of interest', type: [String] })
  interests!: string[];

  @ApiPropertyOptional({ description: 'Reviewer user identifier' })
  reviewedById!: string | null;

  @ApiPropertyOptional({ description: 'Timestamp when the application was reviewed' })
  reviewedAt!: Date | null;

  @ApiPropertyOptional({ description: 'Optional rejection note' })
  reviewNote!: string | null;

  @ApiProperty({ description: 'Timestamp when the application was created' })
  createdAt!: Date;

  @ApiProperty({ description: 'Timestamp when the application was last updated' })
  updatedAt!: Date;

  @ApiProperty({
    description: 'Files associated with this application',
    type: [FileMetadataDto],
  })
  files!: FileMetadataDto[];

  @ApiProperty({ description: 'Number of files associated with this application' })
  fileCount!: number;

  @ApiPropertyOptional({
    description: 'Reviewer display information',
    type: ApplicationActorSummaryDto,
  })
  reviewer!: ApplicationActorSummaryDto | null;

  @ApiPropertyOptional({
    description: 'Payment confirmer display information',
    type: ApplicationActorSummaryDto,
  })
  paymentConfirmer!: ApplicationActorSummaryDto | null;
}
