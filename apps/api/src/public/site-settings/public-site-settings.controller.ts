import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SiteSettingsResponseDto } from '../../site-settings/dto/site-settings-response.dto';
import { SiteSettingsService } from '../../site-settings/site-settings.service';

@ApiTags('Public - Site Settings')
@Controller('api/site-settings')
export class PublicSiteSettingsController {
  constructor(private readonly siteSettingsService: SiteSettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get public membership/footer site settings' })
  @ApiResponse({
    status: 200,
    type: SiteSettingsResponseDto,
  })
  async findOne(): Promise<SiteSettingsResponseDto> {
    return this.siteSettingsService.getPublicSettings();
  }
}
