import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePartnerLogoDto } from './dto/create-partner-logo.dto';
import { MembershipPlanResponseDto } from './dto/membership-plan-response.dto';
import { PartnerLogoResponseDto } from './dto/partner-logo-response.dto';
import { ReorderMembershipPlansDto } from './dto/reorder-membership-plans.dto';
import { ReorderPartnerLogosDto } from './dto/reorder-partner-logos.dto';
import { SiteSettingsResponseDto } from './dto/site-settings-response.dto';
import { SocialLinkResponseDto } from './dto/social-link-response.dto';
import { UpdateMembershipPlanDto } from './dto/update-membership-plan.dto';
import { UpdatePartnerLogoDto } from './dto/update-partner-logo.dto';
import { UpdateSiteSettingsDto } from './dto/update-site-settings.dto';
import { UpdateSocialLinkDto } from './dto/update-social-link.dto';
import {
  DEFAULT_MEMBERSHIP_PLANS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SOCIAL_LINKS,
  MEMBERSHIP_PLAN_KEY_TO_SLUG,
  SITE_SETTINGS_KEY,
} from './site-settings.constants';

type PartnerRecord = {
  id: string;
  name: string;
  websiteUrl: string;
  imagePath: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type SocialLinkRecord = {
  platform: string;
  url: string;
  ariaLabel: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type MembershipPlanRecord = {
  key: string;
  name: string;
  fee: number | null;
  currency: string;
  benefits: string[];
  displayOrder: number;
  isPopular: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class SiteSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAdminSettings(): Promise<SiteSettingsResponseDto> {
    const [settings, partners, socialLinks, membershipPlans] = await Promise.all([
      this.ensureSettingsRecord(),
      this.listPartners(),
      this.ensureDefaultSocialLinks().then(() => this.listSocialLinks()),
      this.ensureDefaultMembershipPlans().then(() => this.listMembershipPlans()),
    ]);

    return this.buildSettingsResponse(
      settings,
      partners,
      socialLinks,
      membershipPlans,
    );
  }

  async getPublicSettings(): Promise<SiteSettingsResponseDto> {
    const [settings, partners, socialLinks, membershipPlans] = await Promise.all([
      this.ensureSettingsRecord(),
      this.listPartners({ isActive: true }),
      this.ensureDefaultSocialLinks().then(() =>
        this.listSocialLinks({ isActive: true }),
      ),
      this.ensureDefaultMembershipPlans().then(() =>
        this.listMembershipPlans({ isActive: true }),
      ),
    ]);

    return this.buildSettingsResponse(
      settings,
      partners,
      socialLinks,
      membershipPlans,
    );
  }

  async updateSettings(
    dto: UpdateSiteSettingsDto,
  ): Promise<SiteSettingsResponseDto> {
    const settings = await this.prisma.siteSettings.upsert({
      where: { key: SITE_SETTINGS_KEY },
      update: {
        membershipProgramsSubtitle: dto.membershipProgramsSubtitle,
        contactTitle: dto.contactTitle,
        contactEmail: dto.contactEmail,
        partnersTitle: dto.partnersTitle,
        privacyPolicyContent: dto.privacyPolicyContent,
        cookiePolicyContent: dto.cookiePolicyContent,
      },
      create: {
        key: SITE_SETTINGS_KEY,
        membershipProgramsSubtitle: dto.membershipProgramsSubtitle,
        contactTitle: dto.contactTitle,
        contactEmail: dto.contactEmail,
        partnersTitle: dto.partnersTitle,
        privacyPolicyContent: dto.privacyPolicyContent,
        cookiePolicyContent: dto.cookiePolicyContent,
      },
    });

    const [partners, socialLinks, membershipPlans] = await Promise.all([
      this.listPartners(),
      this.ensureDefaultSocialLinks().then(() => this.listSocialLinks()),
      this.ensureDefaultMembershipPlans().then(() => this.listMembershipPlans()),
    ]);

    return this.buildSettingsResponse(
      settings,
      partners,
      socialLinks,
      membershipPlans,
    );
  }

  async createPartner(dto: CreatePartnerLogoDto): Promise<PartnerLogoResponseDto> {
    const displayOrder = await this.getNextPartnerDisplayOrder();

    const partner = await this.prisma.partnerLogo.create({
      data: {
        name: dto.name,
        websiteUrl: dto.websiteUrl,
        imagePath: dto.imagePath,
        isActive: dto.isActive ?? true,
        displayOrder,
      },
    });

    return this.buildPartnerResponse(partner);
  }

  async updatePartner(
    id: string,
    dto: UpdatePartnerLogoDto,
  ): Promise<PartnerLogoResponseDto> {
    await this.ensurePartnerExists(id);

    const partner = await this.prisma.partnerLogo.update({
      where: { id },
      data: dto,
    });

    return this.buildPartnerResponse(partner);
  }

  async deletePartner(id: string): Promise<PartnerLogoResponseDto> {
    await this.ensurePartnerExists(id);

    const partner = await this.prisma.partnerLogo.delete({
      where: { id },
    });

    return this.buildPartnerResponse(partner);
  }

  async reorderPartners(dto: ReorderPartnerLogosDto): Promise<void> {
    await this.prisma.$transaction(
      dto.items.map((item) =>
        this.prisma.partnerLogo.update({
          where: { id: item.id },
          data: { displayOrder: item.displayOrder },
        }),
      ),
    );
  }

  async updateSocialLink(
    platform: string,
    dto: UpdateSocialLinkDto,
  ): Promise<SocialLinkResponseDto> {
    this.assertSocialPlatform(platform);
    await this.ensureDefaultSocialLinks();

    const link = await this.prisma.socialLinkSetting.update({
      where: { platform },
      data: {
        url: dto.url,
        ariaLabel: dto.ariaLabel,
        isActive: dto.isActive,
      },
    });

    return this.buildSocialLinkResponse(link);
  }

  async updateMembershipPlan(
    key: string,
    dto: UpdateMembershipPlanDto,
  ): Promise<MembershipPlanResponseDto> {
    this.assertMembershipPlanKey(key);
    await this.ensureDefaultMembershipPlans();

    const plan = await this.prisma.membershipPlan.update({
      where: { key },
      data: {
        name: dto.name,
        fee: dto.fee ?? null,
        currency: dto.currency,
        benefits: dto.benefits
          .map((benefit) => benefit.trim())
          .filter((benefit) => benefit.length > 0),
        isPopular: dto.isPopular,
        isActive: dto.isActive,
      },
    });

    return this.buildMembershipPlanResponse(plan);
  }

  async reorderMembershipPlans(dto: ReorderMembershipPlansDto): Promise<void> {
    dto.items.forEach((item) => this.assertMembershipPlanKey(item.key));

    await this.prisma.$transaction(
      dto.items.map((item) =>
        this.prisma.membershipPlan.update({
          where: { key: item.key },
          data: { displayOrder: item.displayOrder },
        }),
      ),
    );
  }

  private async ensureSettingsRecord() {
    return this.prisma.siteSettings.upsert({
      where: { key: SITE_SETTINGS_KEY },
      update: {},
      create: {
        key: SITE_SETTINGS_KEY,
        ...DEFAULT_SITE_SETTINGS,
      },
    });
  }

  private async ensureDefaultSocialLinks(): Promise<void> {
    await Promise.all(
      DEFAULT_SOCIAL_LINKS.map((link) =>
        this.prisma.socialLinkSetting.upsert({
          where: { platform: link.platform },
          update: {},
          create: link,
        }),
      ),
    );
  }

  private async ensureDefaultMembershipPlans(): Promise<void> {
    await Promise.all(
      DEFAULT_MEMBERSHIP_PLANS.map((plan) =>
        this.prisma.membershipPlan.upsert({
          where: { key: plan.key },
          update: {},
          create: {
            ...plan,
            fee: plan.fee ?? undefined,
          },
        }),
      ),
    );
  }

  private async ensurePartnerExists(id: string) {
    const partner = await this.prisma.partnerLogo.findUnique({
      where: { id },
    });

    if (!partner) {
      throw new NotFoundException('Partner logo not found');
    }

    return partner;
  }

  private listPartners(where?: { isActive?: boolean }) {
    return this.prisma.partnerLogo.findMany({
      where,
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  private listSocialLinks(where?: { isActive?: boolean }) {
    return this.prisma.socialLinkSetting.findMany({
      where,
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  private listMembershipPlans(where?: { isActive?: boolean }) {
    return this.prisma.membershipPlan.findMany({
      where,
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  private async getNextPartnerDisplayOrder(): Promise<number> {
    const result = await this.prisma.partnerLogo.aggregate({
      _max: { displayOrder: true },
    });

    return (result._max.displayOrder ?? -1) + 1;
  }

  private assertSocialPlatform(platform: string): void {
    const exists = DEFAULT_SOCIAL_LINKS.some((item) => item.platform === platform);
    if (!exists) {
      throw new NotFoundException('Social link not found');
    }
  }

  private assertMembershipPlanKey(key: string): void {
    if (!(key in MEMBERSHIP_PLAN_KEY_TO_SLUG)) {
      throw new NotFoundException('Membership plan not found');
    }
  }

  private buildSettingsResponse(
    settings: {
      membershipProgramsSubtitle: string;
      contactTitle: string;
      contactEmail: string;
      partnersTitle: string;
      privacyPolicyContent: string;
      cookiePolicyContent: string;
      updatedAt: Date;
    },
    partners: PartnerRecord[],
    socialLinks: SocialLinkRecord[],
    membershipPlans: MembershipPlanRecord[],
  ): SiteSettingsResponseDto {
    return {
      membershipProgramsSubtitle: settings.membershipProgramsSubtitle,
      contactTitle: settings.contactTitle,
      contactEmail: settings.contactEmail,
      partnersTitle: settings.partnersTitle,
      privacyPolicyContent:
        settings.privacyPolicyContent || DEFAULT_SITE_SETTINGS.privacyPolicyContent,
      cookiePolicyContent:
        settings.cookiePolicyContent || DEFAULT_SITE_SETTINGS.cookiePolicyContent,
      partners: partners.map((partner) => this.buildPartnerResponse(partner)),
      socialLinks: socialLinks.map((link) => this.buildSocialLinkResponse(link)),
      membershipPlans: membershipPlans.map((plan) =>
        this.buildMembershipPlanResponse(plan),
      ),
      updatedAt: settings.updatedAt,
    };
  }

  private buildPartnerResponse(partner: PartnerRecord): PartnerLogoResponseDto {
    return {
      id: partner.id,
      name: partner.name,
      websiteUrl: partner.websiteUrl,
      imagePath: partner.imagePath,
      displayOrder: partner.displayOrder,
      isActive: partner.isActive,
      createdAt: partner.createdAt,
      updatedAt: partner.updatedAt,
    };
  }

  private buildSocialLinkResponse(link: SocialLinkRecord): SocialLinkResponseDto {
    return {
      platform: link.platform,
      url: link.url,
      ariaLabel: link.ariaLabel,
      displayOrder: link.displayOrder,
      isActive: link.isActive,
      createdAt: link.createdAt,
      updatedAt: link.updatedAt,
    };
  }

  private buildMembershipPlanResponse(
    plan: MembershipPlanRecord,
  ): MembershipPlanResponseDto {
    return {
      key: plan.key,
      slug: MEMBERSHIP_PLAN_KEY_TO_SLUG[
        plan.key as keyof typeof MEMBERSHIP_PLAN_KEY_TO_SLUG
      ],
      name: plan.name,
      fee: plan.fee,
      currency: plan.currency,
      benefits: plan.benefits,
      displayOrder: plan.displayOrder,
      isPopular: plan.isPopular,
      isActive: plan.isActive,
      createdAt: plan.createdAt,
      updatedAt: plan.updatedAt,
    };
  }
}
