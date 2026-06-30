import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { useAdminApi } from '../hooks/useAdminApi';
import { toast } from '../lib/toast';

// --- Types ---

interface BoardMember {
  id: string;
  fullName: string;
  title: string;
  position: string;
  shortCv: string;
  photoPath: string | null;
  orcidId: string | null;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

interface UploadedFile {
  id: string;
  storagePath: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

interface FormErrors {
  fullName?: string;
  title?: string;
  position?: string;
  shortCv?: string;
}

// --- Validation ---

function validateForm(
  fullName: string,
  title: string,
  position: string,
  shortCv: string,
): FormErrors {
  const errors: FormErrors = {};
  if (!fullName.trim()) errors.fullName = 'Full name is required.';
  if (!title.trim()) errors.title = 'Title is required.';
  if (!position.trim()) errors.position = 'Position is required.';
  if (!shortCv.trim()) errors.shortCv = 'Short biography is required.';
  return errors;
}

// --- Component ---

export default function BoardMemberFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const api = useAdminApi();

  const isEditMode = Boolean(id);

  // Form state
  const [fullName, setFullName] = useState('');
  const [title, setTitle] = useState('');
  const [position, setPosition] = useState('');
  const [shortCv, setShortCv] = useState('');
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [orcidId, setOrcidId] = useState('');
  const [isActive, setIsActive] = useState(true);

  // UI state
  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Fetch existing member in edit mode
  const fetchMember = useCallback(async () => {
    if (!isEditMode || !id) return;
    setLoading(true);
    setFetchError(null);

    try {
      const response = await api.get<BoardMember>(`/admin/board-members/${id}`);
      const member = response.data;
      setFullName(member.fullName);
      setTitle(member.title);
      setPosition(member.position);
      setShortCv(member.shortCv);
      setPhotoPath(member.photoPath);
      setOrcidId(member.orcidId ?? '');
      setIsActive(member.isActive);
    } catch {
      setFetchError('An error occurred while loading member data.');
    } finally {
      setLoading(false);
    }
  }, [api, id, isEditMode]);

  useEffect(() => {
    void fetchMember();
  }, [fetchMember]);

  // Photo upload
  const handlePhotoUpload = async (file: File) => {
    setUploading(true);
    try {
      const response = await api.upload<UploadedFile>('/admin/uploads', file);
      setPhotoPath(response.data.storagePath);
      toast.success('Photo uploaded.');
    } catch {
      // ApiClient already shows toast on error
    } finally {
      setUploading(false);
    }
  };

  // Submit
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const validationErrors = validateForm(fullName, title, position, shortCv);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      const body = {
        fullName: fullName.trim(),
        title: title.trim(),
        position: position.trim(),
        shortCv: shortCv.trim(),
        photoPath,
        orcidId: orcidId.trim() || null,
        isActive,
      };

      if (isEditMode && id) {
        await api.patch(`/admin/board-members/${id}`, body);
        toast.success('Member successfully updated.');
      } else {
        await api.post('/admin/board-members', body);
        toast.success('Member successfully created.');
      }

      navigate('/admin/board-members');
    } catch {
      // ApiClient already shows toast on error
    } finally {
      setSubmitting(false);
    }
  };

  // Loading state for edit mode
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-gray-200" />
        <div className="space-y-4 rounded-lg bg-white p-6 shadow-sm">
          <div className="h-10 w-full animate-pulse rounded bg-gray-200" />
          <div className="h-10 w-full animate-pulse rounded bg-gray-200" />
          <div className="h-10 w-full animate-pulse rounded bg-gray-200" />
          <div className="h-24 w-full animate-pulse rounded bg-gray-200" />
        </div>
      </div>
    );
  }

  // Fetch error state
  if (fetchError) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {isEditMode ? 'Edit Member' : 'New Member'}
        </h1>
        <div
          role="alert"
          className="flex items-center justify-between rounded-md bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{fetchError}</span>
          <button
            type="button"
            onClick={() => void fetchMember()}
            className="ml-4 rounded-md bg-red-100 px-3 py-1 text-xs font-medium text-red-800 hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">
        {isEditMode ? 'Edit Member' : 'New Member'}
      </h1>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6 rounded-lg bg-white p-6 shadow-sm">
        {/* Full Name */}
        <div>
          <label htmlFor="member-fullname" className="block text-sm font-medium text-gray-700">
            Full Name <span className="text-red-500">*</span>
          </label>
          <input
            id="member-fullname"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={`mt-1 w-full rounded-md border px-3 py-2 text-sm focus:ring-1 focus:outline-none ${
              errors.fullName
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
            }`}
            placeholder="Full name"
          />
          {errors.fullName && (
            <p className="mt-1 text-sm text-red-600" role="alert">{errors.fullName}</p>
          )}
        </div>

        {/* Title */}
        <div>
          <label htmlFor="member-title" className="block text-sm font-medium text-gray-700">
            Title <span className="text-red-500">*</span>
          </label>
          <input
            id="member-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={`mt-1 w-full rounded-md border px-3 py-2 text-sm focus:ring-1 focus:outline-none ${
              errors.title
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
            }`}
            placeholder="Title (e.g., Prof. Dr.)"
          />
          {errors.title && (
            <p className="mt-1 text-sm text-red-600" role="alert">{errors.title}</p>
          )}
        </div>

        {/* Position */}
        <div>
          <label htmlFor="member-position" className="block text-sm font-medium text-gray-700">
            Position <span className="text-red-500">*</span>
          </label>
          <input
            id="member-position"
            type="text"
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            className={`mt-1 w-full rounded-md border px-3 py-2 text-sm focus:ring-1 focus:outline-none ${
              errors.position
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
            }`}
            placeholder="Position (e.g., President)"
          />
          {errors.position && (
            <p className="mt-1 text-sm text-red-600" role="alert">{errors.position}</p>
          )}
        </div>

        {/* Short CV */}
        <div>
          <label htmlFor="member-shortcv" className="block text-sm font-medium text-gray-700">
            Short Biography <span className="text-red-500">*</span>
          </label>
          <textarea
            id="member-shortcv"
            value={shortCv}
            onChange={(e) => setShortCv(e.target.value)}
            rows={5}
            className={`mt-1 w-full rounded-md border px-3 py-2 text-sm focus:ring-1 focus:outline-none ${
              errors.shortCv
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
            }`}
            placeholder="Short biography"
          />
          {errors.shortCv && (
            <p className="mt-1 text-sm text-red-600" role="alert">{errors.shortCv}</p>
          )}
        </div>

        {/* Photo Upload */}
        <div>
          <label htmlFor="member-photo" className="block text-sm font-medium text-gray-700">
            Photo
          </label>
          <div className="mt-1 flex items-center gap-4">
            <input
              id="member-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handlePhotoUpload(file);
              }}
              className="text-sm text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
            />
            {uploading && (
              <span className="text-sm text-gray-500">Uploading...</span>
            )}
          </div>
          {photoPath && (
            <p className="mt-1 text-xs text-gray-500">
              Uploaded: {photoPath}
            </p>
          )}
        </div>

        {/* ORCID ID */}
        <div>
          <label htmlFor="member-orcid" className="block text-sm font-medium text-gray-700">
            ORCID ID
          </label>
          <input
            id="member-orcid"
            type="text"
            value={orcidId}
            onChange={(e) => setOrcidId(e.target.value)}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
            placeholder="0000-0000-0000-0000"
          />
        </div>

        {/* Active checkbox */}
        <div className="flex items-center gap-2">
          <input
            id="member-active"
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <label htmlFor="member-active" className="text-sm font-medium text-gray-700">
            Active
          </label>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
          <button
            type="button"
            onClick={() => navigate('/admin/board-members')}
            className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:ring-2 focus:ring-gray-400 focus:outline-none"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting
              ? 'Saving...'
              : isEditMode
                ? 'Update'
                : 'Create'}
          </button>
        </div>
      </form>
    </div>
  );
}
