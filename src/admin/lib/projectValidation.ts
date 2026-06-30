export interface ProjectFormErrors {
  title?: string;
  description?: string;
  content?: string;
}

/**
 * Validates project form data on the client side.
 * Returns an object with error messages for invalid fields.
 * An empty object means the form is valid.
 */
export function validateProjectForm(
  title: string,
  description: string,
  content: string,
): ProjectFormErrors {
  const errors: ProjectFormErrors = {};
  if (!title.trim()) errors.title = 'Title is required.';
  if (!description.trim()) errors.description = 'Description is required.';
  // TipTap returns <p></p> for empty content — strip HTML tags before checking
  const stripped = content.replace(/<[^>]*>/g, '').trim();
  if (!stripped) errors.content = 'Content is required.';
  return errors;
}
