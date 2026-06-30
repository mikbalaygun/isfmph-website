import { ApiProperty } from '@nestjs/swagger';

export class FileMetadataDto {
  @ApiProperty({ description: 'Unique file identifier' })
  id!: string;

  @ApiProperty({ description: 'Original filename as uploaded by the user' })
  originalName!: string;

  @ApiProperty({
    description: 'MIME type of the file',
    example: 'application/pdf',
  })
  mimeType!: string;

  @ApiProperty({ description: 'File size in bytes' })
  sizeBytes!: number;

  @ApiProperty({ description: 'Timestamp when the file was uploaded' })
  createdAt!: Date;
}
