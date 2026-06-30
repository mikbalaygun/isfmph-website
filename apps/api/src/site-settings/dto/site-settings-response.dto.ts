import { ApiProperty } from '@nestjs/swagger';
import { MembershipPlanResponseDto } from './membership-plan-response.dto';
import { PartnerLogoResponseDto } from './partner-logo-response.dto';
import { SocialLinkResponseDto } from './social-link-response.dto';

export class SiteSettingsResponseDto {
  @ApiProperty()
  membershipProgramsSubtitle!: string;

  @ApiProperty()
  contactTitle!: string;

  @ApiProperty()
  contactEmail!: string;

  @ApiProperty()
  partnersTitle!: string;

  @ApiProperty()
  privacyPolicyContent!: string;

  @ApiProperty()
  cookiePolicyContent!: string;

  @ApiProperty({ type: [PartnerLogoResponseDto] })
  partners!: PartnerLogoResponseDto[];

  @ApiProperty({ type: [SocialLinkResponseDto] })
  socialLinks!: SocialLinkResponseDto[];

  @ApiProperty({ type: [MembershipPlanResponseDto] })
  membershipPlans!: MembershipPlanResponseDto[];

  @ApiProperty()
  updatedAt!: Date;
}
