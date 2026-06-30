import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreatePartnerLogoDto } from '../../site-settings/dto/create-partner-logo.dto';
import { MembershipPlanResponseDto } from '../../site-settings/dto/membership-plan-response.dto';
import { PartnerLogoResponseDto } from '../../site-settings/dto/partner-logo-response.dto';
import { ReorderMembershipPlansDto } from '../../site-settings/dto/reorder-membership-plans.dto';
import { ReorderPartnerLogosDto } from '../../site-settings/dto/reorder-partner-logos.dto';
import { SiteSettingsResponseDto } from '../../site-settings/dto/site-settings-response.dto';
import { SocialLinkResponseDto } from '../../site-settings/dto/social-link-response.dto';
import { UpdateMembershipPlanDto } from '../../site-settings/dto/update-membership-plan.dto';
import { UpdatePartnerLogoDto } from '../../site-settings/dto/update-partner-logo.dto';
import { UpdateSiteSettingsDto } from '../../site-settings/dto/update-site-settings.dto';
import { UpdateSocialLinkDto } from '../../site-settings/dto/update-social-link.dto';
import { SiteSettingsService } from '../../site-settings/site-settings.service';

interface AuthenticatedRequest extends Request {
  user: { userId: string };
}

@ApiTags('Admin - Site Settings')
@ApiBearerAuth()
@Roles('ADMIN')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin/site-settings')
export class AdminSiteSettingsController {
  constructor(
    private readonly siteSettingsService: SiteSettingsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get editable site settings and partners list' })
  @ApiResponse({
    status: 200,
    type: SiteSettingsResponseDto,
  })
  async findOne(): Promise<SiteSettingsResponseDto> {
    return this.siteSettingsService.getAdminSettings();
  }

  @Patch()
  @ApiOperation({ summary: 'Update singleton site settings texts' })
  @ApiResponse({
    status: 200,
    type: SiteSettingsResponseDto,
  })
  async updateSettings(
    @Body() dto: UpdateSiteSettingsDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<SiteSettingsResponseDto> {
    const settings = await this.siteSettingsService.updateSettings(dto);

    await this.auditLogsService.createLog(
      req.user.userId,
      'SITE_SETTINGS_UPDATED',
      'SiteSettings',
      'default',
      settings,
    );

    return settings;
  }

  @Patch('social-links/:platform')
  @ApiOperation({ summary: 'Update a social link entry' })
  @ApiParam({ name: 'platform', description: 'Social platform key' })
  @ApiResponse({
    status: 200,
    type: SocialLinkResponseDto,
  })
  async updateSocialLink(
    @Param('platform') platform: string,
    @Body() dto: UpdateSocialLinkDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<SocialLinkResponseDto> {
    const link = await this.siteSettingsService.updateSocialLink(platform, dto);

    await this.auditLogsService.createLog(
      req.user.userId,
      'SOCIAL_LINK_UPDATED',
      'SocialLinkSetting',
      link.platform,
      link,
    );

    return link;
  }

  @Patch('membership-plans/reorder')
  @ApiOperation({ summary: 'Reorder membership plans' })
  @ApiResponse({ status: 200, description: 'Membership plans reordered' })
  async reorderMembershipPlans(
    @Body() dto: ReorderMembershipPlansDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<void> {
    await this.siteSettingsService.reorderMembershipPlans(dto);

    await this.auditLogsService.createLog(
      req.user.userId,
      'MEMBERSHIP_PLANS_REORDERED',
      'MembershipPlan',
      null,
      { items: dto.items },
    );
  }

  @Patch('membership-plans/:key')
  @ApiOperation({ summary: 'Update a membership plan entry' })
  @ApiParam({ name: 'key', description: 'Membership plan key' })
  @ApiResponse({
    status: 200,
    type: MembershipPlanResponseDto,
  })
  async updateMembershipPlan(
    @Param('key') key: string,
    @Body() dto: UpdateMembershipPlanDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<MembershipPlanResponseDto> {
    const plan = await this.siteSettingsService.updateMembershipPlan(key, dto);

    await this.auditLogsService.createLog(
      req.user.userId,
      'MEMBERSHIP_PLAN_UPDATED',
      'MembershipPlan',
      plan.key,
      plan,
    );

    return plan;
  }

  @Post('partners')
  @ApiOperation({ summary: 'Create a new partner logo entry' })
  @ApiResponse({
    status: 201,
    type: PartnerLogoResponseDto,
  })
  async createPartner(
    @Body() dto: CreatePartnerLogoDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<PartnerLogoResponseDto> {
    const partner = await this.siteSettingsService.createPartner(dto);

    await this.auditLogsService.createLog(
      req.user.userId,
      'PARTNER_LOGO_CREATED',
      'PartnerLogo',
      partner.id,
      partner,
    );

    return partner;
  }

  @Patch('partners/reorder')
  @ApiOperation({ summary: 'Reorder partner logo entries' })
  @ApiResponse({ status: 200, description: 'Partners reordered' })
  async reorderPartners(
    @Body() dto: ReorderPartnerLogosDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<void> {
    await this.siteSettingsService.reorderPartners(dto);

    await this.auditLogsService.createLog(
      req.user.userId,
      'PARTNER_LOGOS_REORDERED',
      'PartnerLogo',
      null,
      { items: dto.items },
    );
  }

  @Patch('partners/:id')
  @ApiOperation({ summary: 'Update a partner logo entry' })
  @ApiParam({ name: 'id', description: 'Partner logo UUID' })
  @ApiResponse({
    status: 200,
    type: PartnerLogoResponseDto,
  })
  async updatePartner(
    @Param('id') id: string,
    @Body() dto: UpdatePartnerLogoDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<PartnerLogoResponseDto> {
    const partner = await this.siteSettingsService.updatePartner(id, dto);

    await this.auditLogsService.createLog(
      req.user.userId,
      'PARTNER_LOGO_UPDATED',
      'PartnerLogo',
      partner.id,
      dto,
    );

    return partner;
  }

  @Delete('partners/:id')
  @ApiOperation({ summary: 'Delete a partner logo entry' })
  @ApiParam({ name: 'id', description: 'Partner logo UUID' })
  @ApiResponse({ status: 200, description: 'Partner deleted' })
  async deletePartner(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<PartnerLogoResponseDto> {
    const partner = await this.siteSettingsService.deletePartner(id);

    await this.auditLogsService.createLog(
      req.user.userId,
      'PARTNER_LOGO_DELETED',
      'PartnerLogo',
      partner.id,
      partner,
    );

    return partner;
  }
}
