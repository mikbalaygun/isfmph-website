export interface NewsFormErrors {
  title?: string;
  excerpt?: string;
  content?: string;
}

/**
 * Validates news form data on the client side.
 * Returns an object with error messages for invalid fields.
 * An empty object means the form is valid.
 */
export function validateNewsForm(title: string, excerpt: string, content: string): NewsFormErrors {
  const errors: NewsFormErrors = {};
  if (!title.trim()) errors.title = 'Title is required.';
  if (!excerpt.trim()) errors.excerpt = 'Excerpt is required.';
  // TipTap returns <p></p> for empty content — strip HTML tags before checking
  const stripped = content.replace(/<[^>]*>/g, '').trim();
  if (!stripped) errors.content = 'Content is required.';
  return errors;
}
