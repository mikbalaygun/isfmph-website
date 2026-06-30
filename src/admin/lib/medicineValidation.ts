export interface MedicineFormErrors {
  title?: string;
  summary?: string;
  content?: string;
}

/**
 * Validates medicine article form data on the client side.
 * Returns an object with error messages for invalid fields.
 * An empty object means the form is valid.
 */
export function validateMedicineForm(
  title: string,
  summary: string,
  content: string,
): MedicineFormErrors {
  const errors: MedicineFormErrors = {};
  if (!title.trim()) errors.title = 'Title is required.';
  if (!summary.trim()) errors.summary = 'Summary is required.';
  // TipTap returns <p></p> for empty content — strip HTML tags before checking
  const stripped = content.replace(/<[^>]*>/g, '').trim();
  if (!stripped) errors.content = 'Content is required.';
  return errors;
}
