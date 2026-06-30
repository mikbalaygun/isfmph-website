import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { RichTextEditor } from '../components/RichTextEditor';
import { useAdminApi } from '../hooks/useAdminApi';
import { validateNewsForm } from '../lib/newsValidation';
import { toast } from '../lib/toast';

// --- Types ---

interface NewsArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImagePath: string | null;
  isPublished: boolean;
  publishedAt: string | null;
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

import type { NewsFormErrors as FormErrors } from '../lib/newsValidation';

// --- Component ---

export default function NewsFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const api = useAdminApi();

  const isEditMode = Boolean(id);

  // Form state
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [coverImagePath, setCoverImagePath] = useState<string | null>(null);
  const [isPublished, setIsPublished] = useState(false);

  // UI state
  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Fetch existing article in edit mode
  const fetchArticle = useCallback(async () => {
    if (!isEditMode || !id) return;
    setLoading(true);
    setFetchError(null);

    try {
      const response = await api.get<NewsArticle>(`/admin/news/${id}`);
      const article = response.data;
      setTitle(article.title);
      setExcerpt(article.excerpt);
      setContent(article.content);
      setCoverImagePath(article.coverImagePath);
      setIsPublished(article.isPublished);
    } catch {
      setFetchError('An error occurred while loading article data.');
    } finally {
      setLoading(false);
    }
  }, [api, id, isEditMode]);

  useEffect(() => {
    void fetchArticle();
  }, [fetchArticle]);

  // Validation (delegated to shared pure function)
  function validate(): FormErrors {
    return validateNewsForm(title, excerpt, content);
  }

  // Cover image upload
  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const response = await api.upload<UploadedFile>('/admin/uploads', file);
      setCoverImagePath(response.data.storagePath);
      toast.success('Image uploaded.');
    } catch {
      // ApiClient already shows toast on error
    } finally {
      setUploading(false);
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
        excerpt: excerpt.trim(),
        content,
        coverImagePath,
        isPublished,
      };

      if (isEditMode && id) {
        await api.patch(`/admin/news/${id}`, body);
        toast.success('Article successfully updated.');
      } else {
        await api.post('/admin/news', body);
        toast.success('Article successfully created.');
      }

      navigate('/admin/news');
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
          {isEditMode ? 'Edit Article' : 'New Article'}
        </h1>
        <div
          role="alert"
          className="flex items-center justify-between rounded-md bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{fetchError}</span>
          <button
            type="button"
            onClick={() => void fetchArticle()}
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
        {isEditMode ? 'Edit Article' : 'New Article'}
      </h1>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6 rounded-lg bg-white p-6 shadow-sm">
        {/* Title */}
        <div>
          <label htmlFor="news-title" className="block text-sm font-medium text-gray-700">
            Title <span className="text-red-500">*</span>
          </label>
          <input
            id="news-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={`mt-1 w-full rounded-md border px-3 py-2 text-sm focus:ring-1 focus:outline-none ${
              errors.title
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
            }`}
            placeholder="Article title"
          />
          {errors.title && (
            <p className="mt-1 text-sm text-red-600" role="alert">{errors.title}</p>
          )}
        </div>

        {/* Excerpt */}
        <div>
          <label htmlFor="news-excerpt" className="block text-sm font-medium text-gray-700">
            Excerpt <span className="text-red-500">*</span>
          </label>
          <textarea
            id="news-excerpt"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            rows={3}
            className={`mt-1 w-full rounded-md border px-3 py-2 text-sm focus:ring-1 focus:outline-none ${
              errors.excerpt
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
            }`}
            placeholder="Short excerpt"
          />
          {errors.excerpt && (
            <p className="mt-1 text-sm text-red-600" role="alert">{errors.excerpt}</p>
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

        {/* Cover Image */}
        <div>
          <label htmlFor="news-cover" className="block text-sm font-medium text-gray-700">
            Cover Image
          </label>
          <div className="mt-1 flex items-center gap-4">
            <input
              id="news-cover"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImageUpload(file);
              }}
              className="text-sm text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
            />
            {uploading && (
              <span className="text-sm text-gray-500">Uploading...</span>
            )}
          </div>
          {coverImagePath && (
            <p className="mt-1 text-xs text-gray-500">
              Uploaded: {coverImagePath}
            </p>
          )}
        </div>

        {/* Published checkbox */}
        <div className="flex items-center gap-2">
          <input
            id="news-published"
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <label htmlFor="news-published" className="text-sm font-medium text-gray-700">
            Publish
          </label>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
          <button
            type="button"
            onClick={() => navigate('/admin/news')}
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
