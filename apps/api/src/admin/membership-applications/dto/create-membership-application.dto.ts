import {
  Equals,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IdentificationDocumentType, MembershipType } from '@prisma/client';

export class CreateMembershipApplicationDto {
  @ApiProperty({ description: 'Full name of the applicant' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @ApiProperty({ description: 'Email address', example: 'user@example.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsEmail()
  email!: string;

  @ApiPropertyOptional({ description: 'Institution or organization name' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  institution?: string;

  @ApiProperty({
    description: 'Membership type',
    enum: MembershipType,
  })
  @IsEnum(MembershipType)
  membershipType!: MembershipType;

  @ApiProperty({
    description: 'Identification document type',
    enum: IdentificationDocumentType,
  })
  @IsEnum(IdentificationDocumentType)
  identificationDocumentType!: IdentificationDocumentType;

  @ApiProperty({ description: 'Identification document number' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  identificationDocumentNumber!: string;

  @ApiProperty({ description: 'Full contact address' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  address!: string;

  @ApiProperty({ description: 'Telephone number' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  phoneNumber!: string;

  @ApiProperty({ description: 'Declared profession or job title' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  profession!: string;

  @ApiProperty({
    description: 'Declared source of funds for the membership fee payment',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  sourceOfFunds!: string;

  @ApiProperty({ description: 'GDPR consent — must be true' })
  @Transform(({ value }) => {
    if (typeof value === 'string') return value.toLowerCase() === 'true';
    return value;
  })
  @IsBoolean()
  @Equals(true)
  gdprConsent!: boolean;
}
