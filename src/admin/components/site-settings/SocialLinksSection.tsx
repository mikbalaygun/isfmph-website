interface SocialLinkItem {
  platform: string
  url: string
  ariaLabel: string
  isActive: boolean
}

interface SocialLinkFormErrors {
  url?: string
  ariaLabel?: string
}

const SOCIAL_PLATFORM_LABELS: Record<string, string> = {
  linkedin: 'LinkedIn',
  x: 'X',
  youtube: 'YouTube',
  facebook: 'Facebook',
  instagram: 'Instagram',
}

export interface SocialLinksSectionProps {
  socialLinks: SocialLinkItem[]
  socialErrors: Record<string, SocialLinkFormErrors>
  savingSocialPlatform: string | null
  onFieldChange: (
    platform: string,
    field: 'url' | 'ariaLabel' | 'isActive',
    value: string | boolean,
  ) => void
  onSave: (platform: string) => void
}

export function SocialLinksSection({
  socialLinks,
  socialErrors,
  savingSocialPlatform,
  onFieldChange,
  onSave,
}: SocialLinksSectionProps) {
  return (
    <section className="rounded-lg bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Social Media Links</h2>
        <p className="mt-1 text-sm text-gray-500">
          Update footer social accounts, accessibility labels, and visibility.
        </p>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        {socialLinks.map((socialLink) => {
          const errorsForLink = socialErrors[socialLink.platform] ?? {}
          const platformLabel =
            SOCIAL_PLATFORM_LABELS[socialLink.platform] ?? socialLink.platform

          return (
            <div
              key={socialLink.platform}
              className="rounded-lg border border-gray-200 p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">{platformLabel}</h3>
                  <p className="mt-1 text-xs text-gray-500">
                    Footer icon and outbound profile URL.
                  </p>
                </div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    checked={socialLink.isActive}
                    onChange={(event) =>
                      onFieldChange(
                        socialLink.platform,
                        'isActive',
                        event.target.checked,
                      )
                    }
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  Visible in footer
                </label>
              </div>

              <div className="mt-4 space-y-4">
                <FieldInput
                  label="Profile URL"
                  value={socialLink.url}
                  onChange={(value) =>
                    onFieldChange(socialLink.platform, 'url', value)
                  }
                  error={errorsForLink.url}
                  placeholder="https://example.com/profile"
                />
                <FieldInput
                  label="Accessibility label"
                  value={socialLink.ariaLabel}
                  onChange={(value) =>
                    onFieldChange(socialLink.platform, 'ariaLabel', value)
                  }
                  error={errorsForLink.ariaLabel}
                  placeholder="ISFMPh on Platform"
                />

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingSocialPlatform === socialLink.platform}
                    onClick={() => onSave(socialLink.platform)}
                    className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {savingSocialPlatform === socialLink.platform
                      ? 'Saving...'
                      : 'Save Link'}
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function FieldInput({
  label,
  value,
  onChange,
  error,
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  placeholder?: string
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <input
        type="text"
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
  )
}
