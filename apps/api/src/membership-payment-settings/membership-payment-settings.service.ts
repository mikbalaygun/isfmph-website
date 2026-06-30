import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MembershipPaymentSettingsResponseDto } from './dto/membership-payment-settings-response.dto';
import { UpdateMembershipPaymentSettingsDto } from './dto/update-membership-payment-settings.dto';
import {
  DEFAULT_MEMBERSHIP_PAYMENT_SETTINGS,
  MEMBERSHIP_PAYMENT_SETTINGS_KEY,
} from './membership-payment-settings.constants';

@Injectable()
export class MembershipPaymentSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings(): Promise<MembershipPaymentSettingsResponseDto> {
    const settings = await this.prisma.membershipPaymentSettings.upsert({
      where: { key: MEMBERSHIP_PAYMENT_SETTINGS_KEY },
      update: {},
      create: {
        key: MEMBERSHIP_PAYMENT_SETTINGS_KEY,
        ...DEFAULT_MEMBERSHIP_PAYMENT_SETTINGS,
      },
    });

    return this.buildResponse(settings);
  }

  async updateSettings(
    dto: UpdateMembershipPaymentSettingsDto,
  ): Promise<MembershipPaymentSettingsResponseDto> {
    const settings = await this.prisma.membershipPaymentSettings.upsert({
      where: { key: MEMBERSHIP_PAYMENT_SETTINGS_KEY },
      update: {
        bankName: dto.bankName,
        accountHolder: dto.accountHolder,
        iban: dto.iban,
        bic: this.normalizeOptionalString(dto.bic),
        paymentInstructions: dto.paymentInstructions,
        showBankDetails: dto.showBankDetails,
        provisionalMessage: dto.provisionalMessage,
      },
      create: {
        key: MEMBERSHIP_PAYMENT_SETTINGS_KEY,
        bankName: dto.bankName,
        accountHolder: dto.accountHolder,
        iban: dto.iban,
        bic: this.normalizeOptionalString(dto.bic),
        paymentInstructions: dto.paymentInstructions,
        showBankDetails: dto.showBankDetails,
        provisionalMessage: dto.provisionalMessage,
      },
    });

    return this.buildResponse(settings);
  }

  private normalizeOptionalString(value?: string): string | null {
    return value && value.trim().length > 0 ? value.trim() : null;
  }

  private buildResponse(settings: {
    bankName: string;
    accountHolder: string;
    iban: string;
    bic: string | null;
    paymentInstructions: string;
    showBankDetails: boolean;
    provisionalMessage: string;
    updatedAt: Date;
  }): MembershipPaymentSettingsResponseDto {
    return {
      bankName: settings.bankName,
      accountHolder: settings.accountHolder,
      iban: settings.iban,
      bic: settings.bic,
      paymentInstructions: settings.paymentInstructions,
      showBankDetails: settings.showBankDetails,
      provisionalMessage: settings.provisionalMessage,
      updatedAt: settings.updatedAt,
    };
  }
}
