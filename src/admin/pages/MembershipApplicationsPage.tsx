import { useCallback, useEffect, useState } from 'react';

import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAdminApi } from '../hooks/useAdminApi';
import { toast } from '../lib/toast';

type MembershipType = 'FULL' | 'UNDERGRADUATE' | 'CORPORATE' | 'HONORARY';
type ApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
type PaymentStatus = 'UNPAID' | 'PAID';
type IdentificationDocumentType =
  | 'ID_CARD'
  | 'FOREIGN_RESIDENT_ID_CARD'
  | 'PASSPORT'
  | 'NATIONAL_ID';

interface FileMetadata {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

interface MembershipPaymentSettings {
  bankName: string;
  accountHolder: string;
  iban: string;
  bic: string | null;
  paymentInstructions: string;
  showBankDetails: boolean;
  provisionalMessage: string;
  updatedAt?: string;
}

interface MembershipApplication {
  id: string;
  fullName: string;
  email: string;
  institution: string;
  membershipType: MembershipType;
  identificationDocumentType: IdentificationDocumentType | null;
  identificationDocumentNumber: string | null;
  address: string | null;
  phoneNumber: string | null;
  profession: string | null;
  sourceOfFunds: string | null;
  status: ApplicationStatus;
  paymentStatus: PaymentStatus;
  paymentConfirmedById: string | null;
  paymentConfirmedAt: string | null;
  paymentNote: string | null;
  gdprConsent: boolean;
  interests: string[];
  reviewedById: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
  reviewer: { fullName: string } | null;
  paymentConfirmer: { fullName: string } | null;
  files?: FileMetadata[];
  fileCount?: number;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const MEMBERSHIP_TYPE_LABELS: Record<MembershipType, string> = {
  FULL: 'Full Member',
  UNDERGRADUATE: 'Undergraduate Member',
  CORPORATE: 'Corporate Member',
  HONORARY: 'Honorary Member',
};

const DOCUMENT_TYPE_LABELS: Record<IdentificationDocumentType, string> = {
  ID_CARD: 'ID card',
  FOREIGN_RESIDENT_ID_CARD: 'Foreign resident ID card',
  PASSPORT: 'Passport',
  NATIONAL_ID: 'National ID number',
};

const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

const APPLICATION_STATUS_STYLES: Record<ApplicationStatus, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  APPROVED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  UNPAID: 'Unpaid',
  PAID: 'Paid',
};

const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  UNPAID: 'bg-slate-100 text-slate-700',
  PAID: 'bg-emerald-100 text-emerald-700',
};

const PAGE_LIMIT = 10;

type StatusFilter = 'all' | ApplicationStatus;
type PaymentFilter = 'all' | PaymentStatus;

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatDateTime(iso: string): string {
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

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const unitIndex = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / Math.pow(1024, unitIndex);
  return `${value.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function displayValue(value: string | null | undefined): string {
  return value && value.trim().length > 0 ? value : '—';
}

function displayAnswer(value: string | null | undefined): string {
  return value && value.trim().length > 0 ? value : 'No answer provided';
}

function getPaymentStatus(application: MembershipApplication): PaymentStatus {
  return application.paymentStatus ?? 'UNPAID';
}

export default function MembershipApplicationsPage() {
  const api = useAdminApi();

  const [applications, setApplications] = useState<MembershipApplication[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [paymentSettings, setPaymentSettings] = useState<MembershipPaymentSettings>({
    bankName: '',
    accountHolder: '',
    iban: '',
    bic: '',
    paymentInstructions: '',
    showBankDetails: false,
    provisionalMessage: '',
  });
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  const [detailTarget, setDetailTarget] = useState<MembershipApplication | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [approveTarget, setApproveTarget] = useState<MembershipApplication | null>(null);
  const [approving, setApproving] = useState(false);

  const [rejectTarget, setRejectTarget] = useState<MembershipApplication | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [rejectNote, setRejectNote] = useState('');

  const [paymentTarget, setPaymentTarget] = useState<MembershipApplication | null>(null);
  const [paymentStatusDraft, setPaymentStatusDraft] = useState<PaymentStatus>('PAID');
  const [paymentNote, setPaymentNote] = useState('');
  const [updatingPayment, setUpdatingPayment] = useState(false);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params: Record<string, string> = {
        page: String(page),
        limit: String(PAGE_LIMIT),
      };

      if (statusFilter !== 'all') params.status = statusFilter;
      if (paymentFilter !== 'all') params.paymentStatus = paymentFilter;

      const response = await api.get<MembershipApplication[]>(
        '/admin/membership-applications',
        params,
      );

      setApplications(response.data);
      setMeta((response.meta as PaginationMeta | undefined) ?? null);
    } catch {
      setError('An error occurred while loading membership applications.');
    } finally {
      setLoading(false);
    }
  }, [api, page, paymentFilter, statusFilter]);

  const fetchPaymentSettings = useCallback(async () => {
    setSettingsLoading(true);
    setSettingsError(null);

    try {
      const response = await api.get<MembershipPaymentSettings>(
        '/admin/membership-payment-settings',
      );
      setPaymentSettings(response.data);
    } catch {
      setSettingsError('Bank account settings could not be loaded.');
    } finally {
      setSettingsLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void fetchApplications();
  }, [fetchApplications]);

  useEffect(() => {
    void fetchPaymentSettings();
  }, [fetchPaymentSettings]);

  const handleViewDetail = async (application: MembershipApplication) => {
    setDetailLoading(true);
    setDetailTarget(application);

    try {
      const response = await api.get<MembershipApplication>(
        `/admin/membership-applications/${application.id}`,
      );
      setDetailTarget(response.data);
      setApplications((current) =>
        current.map((item) =>
          item.id === response.data.id
            ? {
                ...item,
                fileCount: response.data.fileCount ?? response.data.files?.length ?? 0,
              }
            : item,
        ),
      );
    } catch {
      // Keep list-level data if detail fetch fails.
    } finally {
      setDetailLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!approveTarget) return;

    setApproving(true);
    try {
      await api.patch(`/admin/membership-applications/${approveTarget.id}/approve`);
      toast.success('Application approved.');
      setApproveTarget(null);
      setDetailTarget(null);
      void fetchApplications();
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;

    setRejecting(true);
    try {
      await api.patch(`/admin/membership-applications/${rejectTarget.id}/reject`, {
        reviewNote: rejectNote || undefined,
      });
      toast.success('Application rejected.');
      setRejectTarget(null);
      setRejectNote('');
      setDetailTarget(null);
      void fetchApplications();
    } finally {
      setRejecting(false);
    }
  };

  const handleSavePaymentSettings = async () => {
    setSettingsSaving(true);
    try {
      const response = await api.patch<MembershipPaymentSettings>(
        '/admin/membership-payment-settings',
        {
          bankName: paymentSettings.bankName,
          accountHolder: paymentSettings.accountHolder,
          iban: paymentSettings.iban,
          bic: paymentSettings.bic || undefined,
          paymentInstructions: paymentSettings.paymentInstructions,
          showBankDetails: paymentSettings.showBankDetails,
          provisionalMessage: paymentSettings.provisionalMessage,
        },
      );
      setPaymentSettings(response.data);
      toast.success('Bank account settings updated.');
    } finally {
      setSettingsSaving(false);
    }
  };

  const openPaymentDialog = (
    application: MembershipApplication,
    nextStatus: PaymentStatus,
  ) => {
    setPaymentTarget(application);
    setPaymentStatusDraft(nextStatus);
    setPaymentNote(
      nextStatus === 'PAID'
        ? application.paymentNote ?? ''
        : getPaymentStatus(application) === 'PAID'
          ? 'Payment reset to unpaid.'
          : '',
    );
  };

  const handleUpdatePaymentStatus = async () => {
    if (!paymentTarget) return;

    setUpdatingPayment(true);
    try {
      await api.patch(
        `/admin/membership-applications/${paymentTarget.id}/payment-status`,
        {
          paymentStatus: paymentStatusDraft,
          paymentNote: paymentNote || undefined,
        },
      );
      toast.success(
        paymentStatusDraft === 'PAID'
          ? 'Payment marked as paid.'
          : 'Payment marked as unpaid.',
      );
      setPaymentTarget(null);
      setPaymentNote('');
      setDetailTarget(null);
      void fetchApplications();
    } finally {
      setUpdatingPayment(false);
    }
  };

  const isProcessed = (status: ApplicationStatus) =>
    status === 'APPROVED' || status === 'REJECTED';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Membership Applications</h1>
      </div>
      <section className="rounded-lg bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Bank Account Settings</h2>
            <p className="mt-1 text-sm text-gray-500">
              These details are shown on the public membership form for manual bank transfers.
            </p>
          </div>
          {paymentSettings.updatedAt && (
            <span className="text-xs text-gray-500">
              Updated {formatDateTime(paymentSettings.updatedAt)}
            </span>
          )}
        </div>

        {settingsError && (
          <div className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
            {settingsError}
          </div>
        )}

        {settingsLoading ? (
          <div className="mt-4 space-y-3">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="h-10 animate-pulse rounded bg-gray-200" />
            ))}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <label className="flex items-start gap-3 rounded-md border border-gray-200 bg-gray-50 px-4 py-3">
              <input
                type="checkbox"
                checked={paymentSettings.showBankDetails}
                onChange={(event) =>
                  setPaymentSettings((current) => ({
                    ...current,
                    showBankDetails: event.target.checked,
                  }))
                }
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">
                <span className="font-medium text-gray-900">
                  Add bank account (show bank transfer details on the form)
                </span>
                <span className="mt-0.5 block text-gray-500">
                  When enabled, applicants see the bank transfer details on the final step.
                  When disabled, they see the provisional acceptance message below instead.
                </span>
              </span>
            </label>

            <div
              className={`rounded-md border px-4 py-3 text-sm ${
                paymentSettings.showBankDetails
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {paymentSettings.showBankDetails
                ? 'Applicant-facing status: bank transfer details are visible on the final step of the membership form.'
                : 'Applicant-facing status: bank transfer details are hidden. Applicants see the provisional acceptance message instead.'}
            </div>

            {paymentSettings.showBankDetails ? (
              <>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <LabeledInput
                    label="Bank Name"
                    value={paymentSettings.bankName}
                    onChange={(value) =>
                      setPaymentSettings((current) => ({ ...current, bankName: value }))
                    }
                  />
                  <LabeledInput
                    label="Account Holder"
                    value={paymentSettings.accountHolder}
                    onChange={(value) =>
                      setPaymentSettings((current) => ({
                        ...current,
                        accountHolder: value,
                      }))
                    }
                  />
                  <LabeledInput
                    label="IBAN"
                    value={paymentSettings.iban}
                    onChange={(value) =>
                      setPaymentSettings((current) => ({ ...current, iban: value }))
                    }
                  />
                  <LabeledInput
                    label="BIC"
                    value={paymentSettings.bic ?? ''}
                    onChange={(value) =>
                      setPaymentSettings((current) => ({ ...current, bic: value || null }))
                    }
                  />
                </div>

                <LabeledTextarea
                  label="Payment Instructions"
                  value={paymentSettings.paymentInstructions}
                  onChange={(value) =>
                    setPaymentSettings((current) => ({
                      ...current,
                      paymentInstructions: value,
                    }))
                  }
                />
              </>
            ) : (
              <LabeledTextarea
                label="Provisional Acceptance Message"
                value={paymentSettings.provisionalMessage}
                onChange={(value) =>
                  setPaymentSettings((current) => ({
                    ...current,
                    provisionalMessage: value,
                  }))
                }
              />
            )}

            <div className="flex justify-end">
              <button
                type="button"
                disabled={settingsSaving}
                onClick={() => void handleSavePaymentSettings()}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {settingsSaving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value as StatusFilter);
            setPage(1);
          }}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
          aria-label="Application status filter"
        >
          <option value="all">All application statuses</option>
          <option value="PENDING">Pending review</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>

        <select
          value={paymentFilter}
          onChange={(event) => {
            setPaymentFilter(event.target.value as PaymentFilter);
            setPage(1);
          }}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
          aria-label="Payment status filter"
        >
          <option value="all">All payment statuses</option>
          <option value="UNPAID">Unpaid</option>
          <option value="PAID">Paid</option>
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-md bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchApplications()}
            className="ml-4 rounded-md bg-red-100 px-3 py-1 text-xs font-medium text-red-800 hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-xs font-medium uppercase text-gray-500">
              <th className="px-4 py-3">Applicant</th>
              <th className="px-4 py-3">Membership</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Submitted</th>
              <th className="px-4 py-3">Files</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 5 }, (_, index) => (
                <tr key={index} className="animate-pulse">
                  <td className="px-4 py-3"><div className="h-4 w-32 rounded bg-gray-200" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-24 rounded bg-gray-200" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-20 rounded bg-gray-200" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-20 rounded bg-gray-200" /></td>
                  <td className="px-4 py-3"><div className="h-4 w-44 rounded bg-gray-200" /></td>
                </tr>
              ))
            ) : applications.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  No applications found.
                </td>
              </tr>
            ) : (
              applications.map((application) => (
                <tr key={application.id} className="hover:bg-gray-50">
                  <td className="px-4 py-4">
                    <p className="font-medium text-gray-900">{application.fullName}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{application.email}</p>
                    {application.institution && (
                      <p className="mt-1 max-w-56 truncate text-xs text-gray-400">
                        {application.institution}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-4 text-gray-700">
                    <p>{MEMBERSHIP_TYPE_LABELS[application.membershipType]}</p>
                    <p className="mt-0.5 text-xs text-gray-400">
                      {displayValue(application.profession)}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-20 text-xs font-medium text-gray-500">Review</span>
                        <StatusBadge
                          label={APPLICATION_STATUS_LABELS[application.status]}
                          className={APPLICATION_STATUS_STYLES[application.status]}
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-20 text-xs font-medium text-gray-500">Payment</span>
                        <StatusBadge
                          label={PAYMENT_STATUS_LABELS[getPaymentStatus(application)]}
                          className={PAYMENT_STATUS_STYLES[getPaymentStatus(application)]}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-gray-500">
                    {formatDate(application.createdAt)}
                  </td>
                  <td className="px-4 py-4 text-gray-500">
                    {application.fileCount ?? application.files?.length ?? 0}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => void handleViewDetail(application)}
                        className="rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                      >
                        View details
                      </button>
                      {!isProcessed(application.status) && (
                        <>
                          <button
                            type="button"
                            onClick={() => setApproveTarget(application)}
                            className="rounded-md border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-100"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectTarget(application);
                              setRejectNote('');
                            }}
                            className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        disabled={application.status === 'REJECTED'}
                        onClick={() =>
                          openPaymentDialog(
                            application,
                            getPaymentStatus(application) === 'PAID' ? 'UNPAID' : 'PAID',
                          )
                        }
                        className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {getPaymentStatus(application) === 'PAID' ? 'Reset payment' : 'Record payment'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Total {meta.total} applications - Page {meta.page} / {meta.totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {detailTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={(event) => {
            if (event.target === event.currentTarget) setDetailTarget(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-dialog-title"
        >
          <div className="mx-4 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 id="detail-dialog-title" className="text-lg font-semibold text-gray-900">
                Application Detail
              </h2>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                aria-label="Close"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {detailLoading ? (
              <div className="mt-4 space-y-3">
                {Array.from({ length: 10 }, (_, index) => (
                  <div key={index} className="h-4 w-full animate-pulse rounded bg-gray-200" />
                ))}
              </div>
            ) : (
              <div className="mt-4 space-y-6">
                <DetailSection title="Applicant Answers">
                  <div className="grid gap-3 md:grid-cols-2">
                    <DetailRow label="Full Name" value={displayAnswer(detailTarget.fullName)} />
                    <DetailRow label="Email" value={displayAnswer(detailTarget.email)} />
                    <DetailRow
                      label="Membership Type"
                      value={MEMBERSHIP_TYPE_LABELS[detailTarget.membershipType]}
                    />
                    <DetailRow
                      label="Educational Qualification / Institution"
                      value={displayAnswer(detailTarget.institution)}
                    />
                    <DetailRow
                      label="Declared Profession or Job"
                      value={displayAnswer(detailTarget.profession)}
                    />
                    <DetailRow label="Phone" value={displayAnswer(detailTarget.phoneNumber)} />
                    <DetailRow
                      label="GDPR Consent"
                      value={detailTarget.gdprConsent ? 'Yes' : 'No'}
                    />
                    <DetailRow
                      label="Application Date"
                      value={formatDateTime(detailTarget.createdAt)}
                    />
                  </div>
                  <DetailBlock label="Contact Address" value={displayAnswer(detailTarget.address)} />
                </DetailSection>

                <DetailSection title="Identification">
                  <div className="grid gap-3 md:grid-cols-2">
                    <DetailRow
                      label="Document Type"
                      value={
                        detailTarget.identificationDocumentType
                          ? DOCUMENT_TYPE_LABELS[detailTarget.identificationDocumentType]
                          : 'No answer provided'
                      }
                    />
                    <DetailRow
                      label="Document Number"
                      value={displayAnswer(detailTarget.identificationDocumentNumber)}
                    />
                  </div>
                </DetailSection>

                <DetailSection title="Interests, Supporters, and Additional Information">
                  <DetailBlock
                    label="Interests"
                    value={
                      detailTarget.interests.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {detailTarget.interests.map((interest) => (
                            <span
                              key={interest}
                              className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                            >
                              {interest}
                            </span>
                          ))}
                        </div>
                      ) : (
                        'No interests selected'
                      )
                    }
                  />
                  <DetailBlock
                    label="Payment Method, Supporters, and Additional Notes"
                    value={displayAnswer(detailTarget.sourceOfFunds)}
                  />
                </DetailSection>

                <DetailSection title="Application Status">
                  <div className="grid gap-3 md:grid-cols-2">
                    <DetailRow
                      label="Review Status"
                      value={
                        <StatusBadge
                          label={APPLICATION_STATUS_LABELS[detailTarget.status]}
                          className={APPLICATION_STATUS_STYLES[detailTarget.status]}
                        />
                      }
                    />
                    <DetailRow
                      label="Payment Status"
                      value={
                        <StatusBadge
                          label={PAYMENT_STATUS_LABELS[getPaymentStatus(detailTarget)]}
                          className={PAYMENT_STATUS_STYLES[getPaymentStatus(detailTarget)]}
                        />
                      }
                    />
                  </div>
                </DetailSection>

                <DetailSection title="Review Tracking">
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    <DetailRow
                      label="Reviewed By"
                      value={detailTarget.reviewer?.fullName ?? '—'}
                    />
                    <DetailRow
                      label="Review Date"
                      value={detailTarget.reviewedAt ? formatDateTime(detailTarget.reviewedAt) : '—'}
                    />
                  </div>
                  {detailTarget.reviewNote && (
                    <DetailBlock label="Review Note" value={detailTarget.reviewNote} />
                  )}
                </DetailSection>

                <DetailSection title="Payment Tracking">
                  <div
                    className={`mb-3 rounded-md border px-3 py-2 text-xs ${
                      paymentSettings.showBankDetails
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {paymentSettings.showBankDetails
                      ? 'Current public form setting: bank transfer details are visible to applicants.'
                      : 'Current public form setting: bank transfer details are hidden. Applicants see the provisional acceptance message instead.'}
                  </div>
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    <DetailRow
                      label="Confirmed By"
                      value={detailTarget.paymentConfirmer?.fullName ?? '—'}
                    />
                    <DetailRow
                      label="Confirmed At"
                      value={
                        detailTarget.paymentConfirmedAt
                          ? formatDateTime(detailTarget.paymentConfirmedAt)
                          : '—'
                      }
                    />
                  </div>
                  <DetailBlock
                    label="Payment Note"
                    value={displayValue(detailTarget.paymentNote)}
                  />
                </DetailSection>

                <DetailSection title="Uploaded Files">
                  {!detailTarget.files || detailTarget.files.length === 0 ? (
                    <p className="mt-2 text-sm text-gray-500">No files uploaded</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-gray-100" role="list">
                      {detailTarget.files.map((file) => (
                        <li key={file.id} className="flex items-center justify-between py-2">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-gray-900">
                              {file.originalName}
                            </p>
                            <p className="text-xs text-gray-500">
                              {file.mimeType} · {formatFileSize(file.sizeBytes)} · {formatDateTime(file.createdAt)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              api.downloadFile(
                                `/admin/membership-applications/${detailTarget.id}/files/${file.id}`,
                                file.originalName,
                              ).catch(() => {
                                // ApiClient shows toast on error.
                              });
                            }}
                            className="ml-3 shrink-0 rounded-md px-3 py-1 text-sm font-medium text-blue-600 hover:bg-blue-50"
                          >
                            Download
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </DetailSection>
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Close
              </button>
              {!isProcessed(detailTarget.status) && (
                <>
                  <button
                    type="button"
                    onClick={() => setApproveTarget(detailTarget)}
                    className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRejectTarget(detailTarget);
                      setRejectNote('');
                    }}
                    className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                  >
                    Reject
                  </button>
                </>
              )}
              {detailTarget.status !== 'REJECTED' && (
                <button
                  type="button"
                  onClick={() =>
                    openPaymentDialog(
                      detailTarget,
                      getPaymentStatus(detailTarget) === 'PAID' ? 'UNPAID' : 'PAID',
                    )
                  }
                  className="rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900"
                >
                  {getPaymentStatus(detailTarget) === 'PAID' ? 'Reset payment' : 'Record payment'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={approveTarget !== null}
        title="Approve Application"
        message={
          approveTarget ? (
            <>
              Are you sure you want to approve the membership application of{' '}
              <strong>{approveTarget.fullName}</strong>?
            </>
          ) : (
            ''
          )
        }
        confirmLabel={approving ? 'Approving...' : 'Approve'}
        cancelLabel="Cancel"
        variant="default"
        onConfirm={() => void handleApprove()}
        onCancel={() => setApproveTarget(null)}
      />

      <ConfirmDialog
        open={rejectTarget !== null}
        title="Reject Application"
        message={
          rejectTarget ? (
            <div className="space-y-3">
              <p>
                Are you sure you want to reject the membership application of{' '}
                <strong>{rejectTarget.fullName}</strong>?
              </p>
              <div>
                <label htmlFor="reject-note" className="block text-sm font-medium text-gray-700">
                  Rejection Note (optional)
                </label>
                <textarea
                  id="reject-note"
                  rows={3}
                  value={rejectNote}
                  onChange={(event) => setRejectNote(event.target.value)}
                  placeholder="Specify reason for rejection..."
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500 focus:outline-none"
                />
              </div>
            </div>
          ) : (
            ''
          )
        }
        confirmLabel={rejecting ? 'Rejecting...' : 'Reject'}
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={() => void handleReject()}
        onCancel={() => {
          setRejectTarget(null);
          setRejectNote('');
        }}
      />

      <ConfirmDialog
        open={paymentTarget !== null}
        title={paymentStatusDraft === 'PAID' ? 'Mark Payment as Paid' : 'Mark Payment as Unpaid'}
        message={
          paymentTarget ? (
            <div className="space-y-3">
              <p>
                {paymentStatusDraft === 'PAID'
                  ? 'Confirm that the bank transfer has been received for'
                  : 'Reset the payment status to unpaid for'}{' '}
                <strong>{paymentTarget.fullName}</strong>.
              </p>
              <div>
                <label htmlFor="payment-note" className="block text-sm font-medium text-gray-700">
                  Payment Note (optional)
                </label>
                <textarea
                  id="payment-note"
                  rows={3}
                  value={paymentNote}
                  onChange={(event) => setPaymentNote(event.target.value)}
                  placeholder="Reference, internal note, or reconciliation details..."
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>
          ) : (
            ''
          )
        }
        confirmLabel={updatingPayment ? 'Saving...' : 'Save'}
        cancelLabel="Cancel"
        variant="default"
        onConfirm={() => void handleUpdatePaymentStatus()}
        onCancel={() => {
          setPaymentTarget(null);
          setPaymentNote('');
        }}
      />
    </div>
  );
}

function StatusBadge({
  label,
  className,
}: {
  label: string;
  className: string;
}) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>
      {label}
    </span>
  );
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-700">
        {title}
      </h3>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="rounded-md bg-gray-50 px-3 py-2">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
      <div className="mt-1 break-words text-sm text-gray-900">{value}</div>
    </div>
  );
}

function DetailBlock({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="rounded-md bg-gray-50 px-3 py-2">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
      <div className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-gray-900">
        {value}
      </div>
    </div>
  );
}

function LabeledInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
      />
    </div>
  );
}

function LabeledTextarea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <textarea
        rows={4}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
      />
    </div>
  );
}
