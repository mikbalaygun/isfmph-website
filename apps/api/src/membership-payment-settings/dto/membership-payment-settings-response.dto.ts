import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class MembershipPaymentSettingsResponseDto {
  @ApiProperty()
  bankName!: string;

  @ApiProperty()
  accountHolder!: string;

  @ApiProperty()
  iban!: string;

  @ApiPropertyOptional()
  bic!: string | null;

  @ApiProperty()
  paymentInstructions!: string;

  @ApiProperty()
  showBankDetails!: boolean;

  @ApiProperty()
  provisionalMessage!: string;

  @ApiProperty()
  updatedAt!: Date;
}
