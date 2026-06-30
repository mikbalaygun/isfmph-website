export interface GuidelineFormErrors {
  title?: string;
  content?: string;
}

/**
 * Validates guideline form data on the client side.
 * Returns an object with error messages for invalid fields.
 * An empty object means the form is valid.
 */
export function validateGuidelineForm(
  title: string,
  content: string,
): GuidelineFormErrors {
  const errors: GuidelineFormErrors = {};
  if (!title.trim()) errors.title = 'Title is required.';
  // TipTap returns <p></p> for empty content — strip HTML tags before checking
  const stripped = content.replace(/<[^>]*>/g, '').trim();
  if (!stripped) errors.content = 'Content is required.';
  return errors;
}
