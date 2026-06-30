import { useCallback, useEffect, useState } from 'react';

import type { ApiSiteSettings } from '../../lib/siteSettings';
import { useAdminApi } from '../hooks/useAdminApi';
import { toast } from '../lib/toast';

interface LegalPagesForm {
  privacyPolicyContent: string;
  cookiePolicyContent: string;
  updatedAt?: string;
}

const EMPTY_FORM: LegalPagesForm = {
  privacyPolicyContent: '',
  cookiePolicyContent: '',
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

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

function countWords(value: string): number {
  return value
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export default function LegalPagesPage() {
  const api = useAdminApi();

  const [form, setForm] = useState<LegalPagesForm>(EMPTY_FORM);
  const [settings, setSettings] = useState<ApiSiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get<ApiSiteSettings>('/admin/site-settings');
      setSettings(response.data);
      setForm({
        privacyPolicyContent: response.data.privacyPolicyContent,
        cookiePolicyContent: response.data.cookiePolicyContent,
        updatedAt: response.data.updatedAt,
      });
    } catch (fetchError) {
      console.error('Failed to load legal pages', fetchError);
      setError(
        getErrorMessage(fetchError, 'An error occurred while loading legal pages.'),
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void fetchSettings();
  }, [fetchSettings]);

  const updateField = (
    field: 'privacyPolicyContent' | 'cookiePolicyContent',
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSave = async () => {
    if (!settings) {
      return;
    }

    if (!form.privacyPolicyContent.trim() || !form.cookiePolicyContent.trim()) {
      toast.error('Privacy Policy and Cookie Policy content are required.');
      return;
    }

    setSaving(true);

    try {
      const response = await api.patch<ApiSiteSettings>('/admin/site-settings', {
        membershipProgramsSubtitle: settings.membershipProgramsSubtitle,
        contactTitle: settings.contactTitle,
        contactEmail: settings.contactEmail,
        partnersTitle: settings.partnersTitle,
        privacyPolicyContent: form.privacyPolicyContent,
        cookiePolicyContent: form.cookiePolicyContent,
      });

      setSettings(response.data);
      setForm((current) => ({
        ...current,
        updatedAt: response.data.updatedAt,
      }));
      toast.success('Legal pages updated.');
    } catch (saveError) {
      console.error('Failed to save legal pages', saveError);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded bg-gray-200" />
        <div className="h-96 animate-pulse rounded-lg bg-white shadow-sm" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Legal Pages</h1>
          <p className="text-sm text-gray-500">
            Manage public Privacy Policy and Cookie Policy content.
          </p>
        </div>
        {form.updatedAt && (
          <span className="text-xs text-gray-500">
            Updated {formatDateTime(form.updatedAt)}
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
            onClick={() => void fetchSettings()}
            className="ml-4 rounded-md bg-red-100 px-3 py-1 text-xs font-medium text-red-800 hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      )}

      <section className="rounded-lg bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 pb-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Policy Content</h2>
            <p className="mt-1 max-w-2xl text-sm text-gray-500">
              Use plain text. Separate paragraphs with blank lines; bullet-style
              lines are kept as written on the public pages.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Legal Pages'}
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
          <PolicyEditor
            label="Privacy Policy"
            value={form.privacyPolicyContent}
            onChange={(value) => updateField('privacyPolicyContent', value)}
          />
          <PolicyEditor
            label="Cookie Policy"
            value={form.cookiePolicyContent}
            onChange={(value) => updateField('cookiePolicyContent', value)}
          />
        </div>
      </section>
    </div>
  );
}

interface PolicyEditorProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function PolicyEditor({ label, value, onChange }: PolicyEditorProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <label className="text-sm font-medium text-gray-700">{label}</label>
        <span className="text-xs text-gray-400">{countWords(value)} words</span>
      </div>
      <textarea
        value={value}
        rows={18}
        onChange={(event) => onChange(event.target.value)}
        className="w-full resize-y rounded-md border border-gray-300 px-3 py-2 text-sm leading-6 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      />
      <div className="rounded-md border border-gray-200 bg-gray-50 p-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Public Preview
        </p>
        <div className="max-h-56 space-y-3 overflow-y-auto text-sm leading-6 text-gray-700">
          {value
            .split(/\n{2,}/)
            .map((paragraph) => paragraph.trim())
            .filter(Boolean)
            .map((paragraph, index) => (
              <p key={`${label}-${index}`} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
        </div>
      </div>
    </div>
  );
}
