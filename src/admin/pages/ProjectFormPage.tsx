import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { RichTextEditor } from '../components/RichTextEditor';
import { useAdminApi } from '../hooks/useAdminApi';
import { validateProjectForm } from '../lib/projectValidation';
import { toast } from '../lib/toast';

// --- Types ---

interface AttachedPdf {
  id: string;
  originalName: string;
  sizeBytes: number;
}

interface ScientificProject {
  id: string;
  title: string;
  slug: string;
  description: string;
  content: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  pdf: AttachedPdf | null;
}

import type { ProjectFormErrors as FormErrors } from '../lib/projectValidation';

// --- Component ---

export default function ProjectFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const api = useAdminApi();

  const isEditMode = Boolean(id);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');

  // PDF state
  const [pdf, setPdf] = useState<AttachedPdf | null>(null);
  const [pendingPdf, setPendingPdf] = useState<File | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  // UI state
  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Fetch existing project in edit mode
  const fetchProject = useCallback(async () => {
    if (!isEditMode || !id) return;
    setLoading(true);
    setFetchError(null);

    try {
      const response = await api.get<ScientificProject>(`/admin/projects/${id}`);
      const project = response.data;
      setTitle(project.title);
      setDescription(project.description);
      setContent(project.content);
      setPdf(project.pdf);
    } catch {
      setFetchError('An error occurred while loading project data.');
    } finally {
      setLoading(false);
    }
  }, [api, id, isEditMode]);

  useEffect(() => {
    void fetchProject();
  }, [fetchProject]);

  // Validation
  function validate(): FormErrors {
    return validateProjectForm(title, description, content);
  }

  // PDF handlers
  const handlePickPdf = async (file: File) => {
    if (file.type !== 'application/pdf') {
      toast.error('Only PDF files are allowed.');
      return;
    }

    if (!isEditMode || !id) {
      setPendingPdf(file);
      return;
    }

    setPdfBusy(true);
    try {
      const response = await api.upload<AttachedPdf>(
        `/admin/projects/${id}/pdf`,
        file,
      );
      setPdf(response.data);
      toast.success('PDF uploaded.');
    } finally {
      setPdfBusy(false);
      if (pdfInputRef.current) pdfInputRef.current.value = '';
    }
  };

  const handleRemovePdf = async () => {
    if (!isEditMode || !id) {
      setPendingPdf(null);
      return;
    }

    setPdfBusy(true);
    try {
      await api.delete(`/admin/projects/${id}/pdf`);
      setPdf(null);
      toast.success('PDF removed.');
    } finally {
      setPdfBusy(false);
    }
  };

  // Submit
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      const body = {
        title: title.trim(),
        description: description.trim(),
        content,
      };

      if (isEditMode && id) {
        await api.patch(`/admin/projects/${id}`, body);
        toast.success('Project successfully updated.');
      } else {
        const response = await api.post<ScientificProject>('/admin/projects', body);
        if (pendingPdf) {
          await api.upload(`/admin/projects/${response.data.id}/pdf`, pendingPdf);
        }
        toast.success('Project successfully created.');
      }

      navigate('/admin/projects');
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
          <div className="h-24 w-full animate-pulse rounded bg-gray-200" />
          <div className="h-48 w-full animate-pulse rounded bg-gray-200" />
        </div>
      </div>
    );
  }

  // Fetch error state
  if (fetchError) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {isEditMode ? 'Edit Project' : 'New Project'}
        </h1>
        <div
          role="alert"
          className="flex items-center justify-between rounded-md bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{fetchError}</span>
          <button
            type="button"
            onClick={() => void fetchProject()}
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
        {isEditMode ? 'Edit Project' : 'New Project'}
      </h1>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6 rounded-lg bg-white p-6 shadow-sm">
        {/* Title */}
        <div>
          <label htmlFor="project-title" className="block text-sm font-medium text-gray-700">
            Title <span className="text-red-500">*</span>
          </label>
          <input
            id="project-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={`mt-1 w-full rounded-md border px-3 py-2 text-sm focus:ring-1 focus:outline-none ${
              errors.title
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
            }`}
            placeholder="Project title"
          />
          {errors.title && (
            <p className="mt-1 text-sm text-red-600" role="alert">{errors.title}</p>
          )}
        </div>

        {/* Description */}
        <div>
          <label htmlFor="project-description" className="block text-sm font-medium text-gray-700">
            Description <span className="text-red-500">*</span>
          </label>
          <textarea
            id="project-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className={`mt-1 w-full rounded-md border px-3 py-2 text-sm focus:ring-1 focus:outline-none ${
              errors.description
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
            }`}
            placeholder="Project description"
          />
          {errors.description && (
            <p className="mt-1 text-sm text-red-600" role="alert">{errors.description}</p>
          )}
        </div>

        {/* Content (RichTextEditor) */}
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Content <span className="text-red-500">*</span>
          </label>
          <div className="mt-1">
            <RichTextEditor content={content} onChange={setContent} />
          </div>
          {errors.content && (
            <p className="mt-1 text-sm text-red-600" role="alert">{errors.content}</p>
          )}
        </div>

        {/* PDF */}
        <div>
          <label className="block text-sm font-medium text-gray-700">
            PDF <span className="text-gray-400">(optional)</span>
          </label>
          {pdf || pendingPdf ? (
            <div className="mt-1 flex items-center justify-between rounded-md border border-gray-200 bg-gray-50 px-3 py-2">
              <span className="truncate text-sm text-gray-700">
                {pdf?.originalName ?? pendingPdf?.name}
              </span>
              <button
                type="button"
                onClick={() => void handleRemovePdf()}
                disabled={pdfBusy}
                className="ml-3 rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                Remove
              </button>
            </div>
          ) : (
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf,.pdf"
              disabled={pdfBusy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handlePickPdf(file);
              }}
              className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
            />
          )}
          <p className="mt-1 text-xs text-gray-400">PDF only, up to 10 MB.</p>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
          <button
            type="button"
            onClick={() => navigate('/admin/projects')}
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
