import { useCallback, useEffect, useState } from 'react';

import { buildImageUrl } from '../../lib/apiMappers';
import type {
  ApiSiteSettings,
  ApiSiteSettingsMembershipPlan,
  ApiSiteSettingsPartner,
  ApiSiteSettingsSocialLink,
} from '../../lib/siteSettings';
import { MembershipPlansSection } from '../components/site-settings/MembershipPlansSection';
import { SocialLinksSection } from '../components/site-settings/SocialLinksSection';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAdminApi } from '../hooks/useAdminApi';
import { toast } from '../lib/toast';

interface UploadedFile {
  id: string;
  storagePath: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

interface SiteSettingsForm {
  membershipProgramsSubtitle: string;
  contactTitle: string;
  contactEmail: string;
  partnersTitle: string;
  privacyPolicyContent: string;
  cookiePolicyContent: string;
  updatedAt?: string;
}

interface PartnerFormState {
  name: string;
  websiteUrl: string;
  imagePath: string;
  isActive: boolean;
}

interface PartnerFormErrors {
  name?: string;
  websiteUrl?: string;
  imagePath?: string;
}

interface SocialLinkFormErrors {
  url?: string;
  ariaLabel?: string;
}

interface MembershipPlanFormErrors {
  name?: string;
  feeInput?: string;
  currency?: string;
  benefitsText?: string;
}

type EditableMembershipPlan = ApiSiteSettingsMembershipPlan & {
  feeInput: string;
  benefitsText: string;
};

const DEFAULT_SETTINGS_FORM: SiteSettingsForm = {
  membershipProgramsSubtitle:
    'Tailored membership programs for every stage of your professional journey',
  contactTitle: 'Contact',
  contactEmail: 'info@isfmph.org',
  partnersTitle: 'Partners',
  privacyPolicyContent: '',
  cookiePolicyContent: '',
};

const EMPTY_PARTNER_FORM: PartnerFormState = {
  name: '',
  websiteUrl: '',
  imagePath: '',
  isActive: true,
};

function formatDateTime(iso?: string): string {
  if (!iso) return '';

  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

function sortByDisplayOrder<T extends { displayOrder: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.displayOrder - b.displayOrder);
}

function toEditableMembershipPlan(
  plan: ApiSiteSettingsMembershipPlan,
): EditableMembershipPlan {
  return {
    ...plan,
    feeInput: plan.fee === null ? '' : String(plan.fee),
    benefitsText: plan.benefits.join('\n'),
  };
}

function parseBenefits(benefitsText: string): string[] {
  return benefitsText
    .split('\n')
    .map((benefit) => benefit.trim())
    .filter((benefit) => benefit.length > 0);
}

function parseMembershipFee(feeInput: string): number | null {
  const trimmed = feeInput.trim();
  if (!trimmed) {
    return null;
  }

  return Number(trimmed);
}

export default function SiteSettingsPage() {
  const api = useAdminApi();

  const [settings, setSettings] = useState<SiteSettingsForm>(DEFAULT_SETTINGS_FORM);
  const [socialLinks, setSocialLinks] = useState<ApiSiteSettingsSocialLink[]>([]);
  const [membershipPlans, setMembershipPlans] = useState<EditableMembershipPlan[]>(
    [],
  );
  const [partners, setPartners] = useState<ApiSiteSettingsPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settingsSaving, setSettingsSaving] = useState(false);

  const [socialErrors, setSocialErrors] = useState<
    Record<string, SocialLinkFormErrors>
  >({});
  const [savingSocialPlatform, setSavingSocialPlatform] = useState<string | null>(
    null,
  );

  const [membershipPlanErrors, setMembershipPlanErrors] = useState<
    Record<string, MembershipPlanFormErrors>
  >({});
  const [savingMembershipPlanKey, setSavingMembershipPlanKey] = useState<
    string | null
  >(null);
  const [reorderingPlans, setReorderingPlans] = useState(false);

  const [editingPartnerId, setEditingPartnerId] = useState<string | null>(null);
  const [partnerForm, setPartnerForm] = useState<PartnerFormState>(EMPTY_PARTNER_FORM);
  const [partnerErrors, setPartnerErrors] = useState<PartnerFormErrors>({});
  const [partnerSaving, setPartnerSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [reorderingPartners, setReorderingPartners] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ApiSiteSettingsPartner | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchSiteSettings = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get<ApiSiteSettings>('/admin/site-settings');
      const data = response.data;

      setSettings({
        membershipProgramsSubtitle: data.membershipProgramsSubtitle,
        contactTitle: data.contactTitle,
        contactEmail: data.contactEmail,
        partnersTitle: data.partnersTitle,
        privacyPolicyContent: data.privacyPolicyContent,
        cookiePolicyContent: data.cookiePolicyContent,
        updatedAt: data.updatedAt,
      });
      setSocialLinks(sortByDisplayOrder(data.socialLinks));
      setMembershipPlans(
        sortByDisplayOrder(data.membershipPlans).map((plan) =>
          toEditableMembershipPlan(plan),
        ),
      );
      setPartners(sortByDisplayOrder(data.partners));
      setSocialErrors({});
      setMembershipPlanErrors({});
    } catch (fetchError) {
      console.error('Failed to load site settings', fetchError);
      setError(
        getErrorMessage(
          fetchError,
          'An error occurred while loading site settings.',
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void fetchSiteSettings();
  }, [fetchSiteSettings]);

  const resetPartnerForm = () => {
    setEditingPartnerId(null);
    setPartnerForm(EMPTY_PARTNER_FORM);
    setPartnerErrors({});
  };

  const startEditingPartner = (partner: ApiSiteSettingsPartner) => {
    setEditingPartnerId(partner.id);
    setPartnerErrors({});
    setPartnerForm({
      name: partner.name,
      websiteUrl: partner.websiteUrl,
      imagePath: partner.imagePath,
      isActive: partner.isActive,
    });
  };

  const validatePartnerForm = (): PartnerFormErrors => {
    const nextErrors: PartnerFormErrors = {};

    if (!partnerForm.name.trim()) {
      nextErrors.name = 'Partner name is required.';
    }

    if (!partnerForm.websiteUrl.trim()) {
      nextErrors.websiteUrl = 'Website URL is required.';
    } else if (!isValidHttpUrl(partnerForm.websiteUrl.trim())) {
      nextErrors.websiteUrl = 'Website URL must start with http:// or https://';
    }

    if (!partnerForm.imagePath.trim()) {
      nextErrors.imagePath = 'Partner logo is required.';
    }

    return nextErrors;
  };

  const validateSocialLink = (
    socialLink: ApiSiteSettingsSocialLink,
  ): SocialLinkFormErrors => {
    const nextErrors: SocialLinkFormErrors = {};

    if (!socialLink.url.trim()) {
      nextErrors.url = 'Profile URL is required.';
    } else if (!isValidHttpUrl(socialLink.url.trim())) {
      nextErrors.url = 'Profile URL must start with http:// or https://';
    }

    if (!socialLink.ariaLabel.trim()) {
      nextErrors.ariaLabel = 'Accessibility label is required.';
    }

    return nextErrors;
  };

  const validateMembershipPlan = (
    plan: EditableMembershipPlan,
  ): MembershipPlanFormErrors => {
    const nextErrors: MembershipPlanFormErrors = {};
    const parsedFee = parseMembershipFee(plan.feeInput);
    const benefits = parseBenefits(plan.benefitsText);

    if (!plan.name.trim()) {
      nextErrors.name = 'Plan name is required.';
    }

    if (plan.feeInput.trim()) {
      if (!Number.isFinite(parsedFee) || !Number.isInteger(parsedFee)) {
        nextErrors.feeInput = 'Annual fee must be a whole number.';
      } else if ((parsedFee ?? 0) < 0) {
        nextErrors.feeInput = 'Annual fee cannot be negative.';
      }
    }

    if (!plan.currency.trim()) {
      nextErrors.currency = 'Currency code is required.';
    }

    if (benefits.length === 0) {
      nextErrors.benefitsText = 'Add at least one benefit.';
    }

    return nextErrors;
  };

  const updateSocialLinkField = (
    platform: string,
    field: 'url' | 'ariaLabel' | 'isActive',
    value: string | boolean,
  ) => {
    setSocialLinks((current) =>
      current.map((link) =>
        link.platform === platform ? { ...link, [field]: value } : link,
      ),
    );
    setSocialErrors((current) => ({
      ...current,
      [platform]: {
        ...current[platform],
        ...(field === 'url' ? { url: undefined } : {}),
        ...(field === 'ariaLabel' ? { ariaLabel: undefined } : {}),
      },
    }));
  };

  const updateMembershipPlanField = (
    key: string,
    field:
      | 'name'
      | 'feeInput'
      | 'currency'
      | 'benefitsText'
      | 'isPopular'
      | 'isActive',
    value: string | boolean,
  ) => {
    setMembershipPlans((current) =>
      current.map((plan) => (plan.key === key ? { ...plan, [field]: value } : plan)),
    );
    setMembershipPlanErrors((current) => ({
      ...current,
      [key]: {
        ...current[key],
        ...(field === 'name' ? { name: undefined } : {}),
        ...(field === 'feeInput' ? { feeInput: undefined } : {}),
        ...(field === 'currency' ? { currency: undefined } : {}),
        ...(field === 'benefitsText' ? { benefitsText: undefined } : {}),
      },
    }));
  };

  const handleSaveSettings = async () => {
    setSettingsSaving(true);

    try {
      const response = await api.patch<ApiSiteSettings>('/admin/site-settings', {
        membershipProgramsSubtitle: settings.membershipProgramsSubtitle,
        contactTitle: settings.contactTitle,
        contactEmail: settings.contactEmail,
        partnersTitle: settings.partnersTitle,
        privacyPolicyContent: settings.privacyPolicyContent,
        cookiePolicyContent: settings.cookiePolicyContent,
      });

      setSettings((current) => ({
        ...current,
        updatedAt: response.data.updatedAt,
      }));
      toast.success('Site section texts updated.');
    } catch (saveError) {
      console.error('Failed to save site settings', saveError);
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleSaveSocialLink = async (platform: string) => {
    const socialLink = socialLinks.find((item) => item.platform === platform);
    if (!socialLink) {
      return;
    }

    const validationErrors = validateSocialLink(socialLink);
    if (Object.keys(validationErrors).length > 0) {
      setSocialErrors((current) => ({
        ...current,
        [platform]: validationErrors,
      }));
      return;
    }

    setSavingSocialPlatform(platform);

    try {
      const response = await api.patch<ApiSiteSettingsSocialLink>(
        `/admin/site-settings/social-links/${platform}`,
        {
          url: socialLink.url.trim(),
          ariaLabel: socialLink.ariaLabel.trim(),
          isActive: socialLink.isActive,
        },
      );

      setSocialLinks((current) =>
        sortByDisplayOrder(
          current.map((item) =>
            item.platform === platform ? response.data : item,
          ),
        ),
      );
      toast.success(`${platform} link updated.`);
    } catch (saveError) {
      console.error('Failed to save social link', { platform, error: saveError });
    } finally {
      setSavingSocialPlatform(null);
    }
  };

  const handleSaveMembershipPlan = async (key: string) => {
    const plan = membershipPlans.find((item) => item.key === key);
    if (!plan) {
      return;
    }

    const validationErrors = validateMembershipPlan(plan);
    if (Object.keys(validationErrors).length > 0) {
      setMembershipPlanErrors((current) => ({
        ...current,
        [key]: validationErrors,
      }));
      return;
    }

    setSavingMembershipPlanKey(key);

    try {
      const response = await api.patch<ApiSiteSettingsMembershipPlan>(
        `/admin/site-settings/membership-plans/${key}`,
        {
          name: plan.name.trim(),
          fee: parseMembershipFee(plan.feeInput),
          currency: plan.currency.trim().toUpperCase(),
          benefits: parseBenefits(plan.benefitsText),
          isPopular: plan.isPopular,
          isActive: plan.isActive,
        },
      );

      setMembershipPlans((current) =>
        sortByDisplayOrder(
          current.map((item) =>
            item.key === key ? toEditableMembershipPlan(response.data) : item,
          ),
        ),
      );
      toast.success(`${response.data.name} updated.`);
    } catch (saveError) {
      console.error('Failed to save membership plan', { key, error: saveError });
    } finally {
      setSavingMembershipPlanKey(null);
    }
  };

  const handleReorderMembershipPlan = async (
    index: number,
    direction: 'up' | 'down',
  ) => {
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= membershipPlans.length) {
      return;
    }

    setReorderingPlans(true);

    const current = membershipPlans[index];
    const adjacent = membershipPlans[swapIndex];

    try {
      await api.patch('/admin/site-settings/membership-plans/reorder', {
        items: [
          { key: current.key, displayOrder: adjacent.displayOrder },
          { key: adjacent.key, displayOrder: current.displayOrder },
        ],
      });

      setMembershipPlans((plans) =>
        sortByDisplayOrder(
          plans.map((plan) => {
            if (plan.key === current.key) {
              return { ...plan, displayOrder: adjacent.displayOrder };
            }
            if (plan.key === adjacent.key) {
              return { ...plan, displayOrder: current.displayOrder };
            }
            return plan;
          }),
        ),
      );

      toast.success('Membership plan order updated.');
    } catch (reorderError) {
      console.error('Failed to reorder membership plans', reorderError);
    } finally {
      setReorderingPlans(false);
    }
  };

  const handleLogoUpload = async (file: File) => {
    setUploading(true);

    try {
      const response = await api.upload<UploadedFile>('/admin/uploads', file);
      setPartnerForm((current) => ({
        ...current,
        imagePath: response.data.storagePath,
      }));
      setPartnerErrors((current) => ({
        ...current,
        imagePath: undefined,
      }));
      toast.success('Partner logo uploaded.');
    } catch (uploadError) {
      console.error('Failed to upload partner logo', uploadError);
    } finally {
      setUploading(false);
    }
  };

  const handleSavePartner = async () => {
    const validationErrors = validatePartnerForm();
    setPartnerErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setPartnerSaving(true);

    try {
      const body = {
        name: partnerForm.name.trim(),
        websiteUrl: partnerForm.websiteUrl.trim(),
        imagePath: partnerForm.imagePath.trim(),
        isActive: partnerForm.isActive,
      };

      if (editingPartnerId) {
        await api.patch<ApiSiteSettingsPartner>(
          `/admin/site-settings/partners/${editingPartnerId}`,
          body,
        );
        toast.success('Partner updated.');
      } else {
        await api.post<ApiSiteSettingsPartner>('/admin/site-settings/partners', body);
        toast.success('Partner created.');
      }

      resetPartnerForm();
      void fetchSiteSettings();
    } catch (saveError) {
      console.error('Failed to save partner', saveError);
    } finally {
      setPartnerSaving(false);
    }
  };

  const handleTogglePartner = async (partner: ApiSiteSettingsPartner) => {
    try {
      await api.patch<ApiSiteSettingsPartner>(
        `/admin/site-settings/partners/${partner.id}`,
        {
          isActive: !partner.isActive,
        },
      );

      setPartners((current) =>
        current.map((item) =>
          item.id === partner.id ? { ...item, isActive: !item.isActive } : item,
        ),
      );

      if (editingPartnerId === partner.id) {
        setPartnerForm((current) => ({
          ...current,
          isActive: !partner.isActive,
        }));
      }

      toast.success(
        partner.isActive ? 'Partner hidden from footer.' : 'Partner published to footer.',
      );
    } catch (toggleError) {
      console.error('Failed to toggle partner visibility', toggleError);
    }
  };

  const handleReorderPartner = async (
    index: number,
    direction: 'up' | 'down',
  ) => {
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= partners.length) {
      return;
    }

    setReorderingPartners(true);

    const current = partners[index];
    const adjacent = partners[swapIndex];

    try {
      await api.patch('/admin/site-settings/partners/reorder', {
        items: [
          { id: current.id, displayOrder: adjacent.displayOrder },
          { id: adjacent.id, displayOrder: current.displayOrder },
        ],
      });

      const nextPartners = [...partners];
      nextPartners[index] = {
        ...current,
        displayOrder: adjacent.displayOrder,
      };
      nextPartners[swapIndex] = {
        ...adjacent,
        displayOrder: current.displayOrder,
      };

      setPartners(sortByDisplayOrder(nextPartners));
    } catch (reorderError) {
      console.error('Failed to reorder partners', reorderError);
    } finally {
      setReorderingPartners(false);
    }
  };

  const handleDeletePartner = async () => {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);

    try {
      await api.delete(`/admin/site-settings/partners/${deleteTarget.id}`);
      toast.success('Partner deleted.');

      if (editingPartnerId === deleteTarget.id) {
        resetPartnerForm();
      }

      setDeleteTarget(null);
      void fetchSiteSettings();
    } catch (deleteError) {
      console.error('Failed to delete partner', deleteError);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded bg-gray-200" />
        <div className="h-64 animate-pulse rounded-lg bg-white shadow-sm" />
        <div className="h-64 animate-pulse rounded-lg bg-white shadow-sm" />
        <div className="h-64 animate-pulse rounded-lg bg-white shadow-sm" />
        <div className="h-80 animate-pulse rounded-lg bg-white shadow-sm" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Site Settings</h1>
          <p className="text-sm text-gray-500">
            Manage membership plans, footer contact details, social links, and
            partners from one place.
          </p>
        </div>
        {settings.updatedAt && (
          <span className="text-xs text-gray-500">
            Section texts updated {formatDateTime(settings.updatedAt)}
          </span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-md bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchSiteSettings()}
            className="ml-4 rounded-md bg-red-100 px-3 py-1 text-xs font-medium text-red-800 hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      )}

      <section className="rounded-lg bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Public Section Texts</h2>
            <p className="mt-1 text-sm text-gray-500">
              These text values are rendered directly on the membership page and
              footer.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <LabeledTextarea
            label='Membership subtitle ("Tailored membership programs...")'
            value={settings.membershipProgramsSubtitle}
            onChange={(value) =>
              setSettings((current) => ({
                ...current,
                membershipProgramsSubtitle: value,
              }))
            }
          />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <LabeledInput
              label="Contact section title"
              value={settings.contactTitle}
              onChange={(value) =>
                setSettings((current) => ({
                  ...current,
                  contactTitle: value,
                }))
              }
            />
            <LabeledInput
              label="Contact email"
              type="email"
              value={settings.contactEmail}
              onChange={(value) =>
                setSettings((current) => ({
                  ...current,
                  contactEmail: value,
                }))
              }
            />
            <LabeledInput
              label="Partners section title"
              value={settings.partnersTitle}
              onChange={(value) =>
                setSettings((current) => ({
                  ...current,
                  partnersTitle: value,
                }))
              }
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={settingsSaving}
              onClick={() => void handleSaveSettings()}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {settingsSaving ? 'Saving...' : 'Save Section Texts'}
            </button>
          </div>
        </div>
      </section>

      <SocialLinksSection
        socialLinks={socialLinks}
        socialErrors={socialErrors}
        savingSocialPlatform={savingSocialPlatform}
        onFieldChange={updateSocialLinkField}
        onSave={(platform) => void handleSaveSocialLink(platform)}
      />

      <MembershipPlansSection
        membershipPlans={membershipPlans}
        membershipPlanErrors={membershipPlanErrors}
        savingMembershipPlanKey={savingMembershipPlanKey}
        reorderingPlans={reorderingPlans}
        onFieldChange={updateMembershipPlanField}
        onSave={(key) => void handleSaveMembershipPlan(key)}
        onReorder={(index, direction) =>
          void handleReorderMembershipPlan(index, direction)
        }
      />

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                {editingPartnerId ? 'Edit Partner' : 'New Partner'}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Upload a logo and define the public destination URL.
              </p>
            </div>
            {editingPartnerId && (
              <button
                type="button"
                onClick={resetPartnerForm}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Clear
              </button>
            )}
          </div>

          <div className="mt-4 space-y-4">
            <LabeledInput
              label="Partner name"
              value={partnerForm.name}
              onChange={(value) => {
                setPartnerForm((current) => ({ ...current, name: value }));
                setPartnerErrors((current) => ({ ...current, name: undefined }));
              }}
              error={partnerErrors.name}
            />

            <LabeledInput
              label="Website URL"
              value={partnerForm.websiteUrl}
              onChange={(value) => {
                setPartnerForm((current) => ({ ...current, websiteUrl: value }));
                setPartnerErrors((current) => ({
                  ...current,
                  websiteUrl: undefined,
                }));
              }}
              error={partnerErrors.websiteUrl}
              placeholder="https://example.org"
            />

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Logo</label>
              <div className="flex flex-col gap-3 rounded-lg border border-dashed border-gray-300 p-4">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  disabled={uploading}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      void handleLogoUpload(file);
                    }
                  }}
                  className="text-sm text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
                />
                {uploading && <span className="text-sm text-gray-500">Uploading...</span>}
                {partnerForm.imagePath && (
                  <div className="flex items-center gap-3">
                    <img
                      src={buildImageUrl(partnerForm.imagePath)}
                      alt="Partner logo preview"
                      className="h-12 w-24 rounded border border-gray-200 bg-white object-contain p-2"
                    />
                    <span className="text-xs text-gray-500">{partnerForm.imagePath}</span>
                  </div>
                )}
              </div>
              {partnerErrors.imagePath && (
                <p className="text-sm text-red-600">{partnerErrors.imagePath}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                id="partner-active"
                type="checkbox"
                checked={partnerForm.isActive}
                onChange={(event) =>
                  setPartnerForm((current) => ({
                    ...current,
                    isActive: event.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="partner-active" className="text-sm font-medium text-gray-700">
                Visible in footer
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={partnerSaving || uploading}
                onClick={() => void handleSavePartner()}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {partnerSaving
                  ? 'Saving...'
                  : editingPartnerId
                    ? 'Update Partner'
                    : 'Create Partner'}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Partners</h2>
              <p className="mt-1 text-sm text-gray-500">
                Control order and visibility of footer partner logos.
              </p>
            </div>
            <span className="text-xs text-gray-500">{partners.length} total</span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-xs font-medium uppercase text-gray-500">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Logo</th>
                  <th className="px-4 py-3">Partner</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {partners.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                      No partners configured yet.
                    </td>
                  </tr>
                ) : (
                  partners.map((partner, index) => (
                    <tr key={partner.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-500">
                        <div className="flex items-center gap-1">
                          <span className="w-6 text-center">
                            {partner.displayOrder + 1}
                          </span>
                          <div className="flex flex-col">
                            <button
                              type="button"
                              disabled={index === 0 || reorderingPartners}
                              onClick={() => void handleReorderPartner(index, 'up')}
                              className="rounded p-0.5 text-gray-400 hover:bg-gray-200 hover:text-gray-600 disabled:cursor-not-allowed disabled:opacity-30"
                              aria-label={`Move ${partner.name} up`}
                            >
                              <svg
                                className="h-3.5 w-3.5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M5 15l7-7 7 7"
                                />
                              </svg>
                            </button>
                            <button
                              type="button"
                              disabled={
                                index === partners.length - 1 || reorderingPartners
                              }
                              onClick={() => void handleReorderPartner(index, 'down')}
                              className="rounded p-0.5 text-gray-400 hover:bg-gray-200 hover:text-gray-600 disabled:cursor-not-allowed disabled:opacity-30"
                              aria-label={`Move ${partner.name} down`}
                            >
                              <svg
                                className="h-3.5 w-3.5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M19 9l-7 7-7-7"
                                />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <img
                          src={buildImageUrl(partner.imagePath)}
                          alt={partner.name}
                          className="h-10 w-20 rounded border border-gray-200 bg-white object-contain p-2"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{partner.name}</p>
                        <a
                          href={partner.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 hover:text-blue-700"
                        >
                          {partner.websiteUrl}
                        </a>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => void handleTogglePartner(partner)}
                          className="focus:outline-none"
                          aria-label={`${partner.name} ${
                            partner.isActive ? 'hide' : 'show'
                          }`}
                        >
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                              partner.isActive
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {partner.isActive ? 'Visible' : 'Hidden'}
                          </span>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => startEditingPartner(partner)}
                            className="rounded-md px-3 py-1 text-sm font-medium text-blue-600 hover:bg-blue-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(partner)}
                            className="rounded-md px-3 py-1 text-sm font-medium text-red-600 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Partner"
        message={
          deleteTarget ? (
            <>
              Are you sure you want to delete partner <strong>{deleteTarget.name}</strong>?
            </>
          ) : (
            ''
          )
        }
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={() => void handleDeletePartner()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function LabeledInput({
  label,
  value,
  onChange,
  error,
  type = 'text',
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={`rounded-md border px-3 py-2 text-sm focus:ring-1 focus:outline-none ${
          error
            ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
            : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
        }`}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

function LabeledTextarea({
  label,
  value,
  onChange,
  rows = 4,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <textarea
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
      />
    </div>
  );
}
