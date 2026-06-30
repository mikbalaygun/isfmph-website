const TURKISH_CHAR_MAP: Record<string, string> = {
  ç: 'c',
  Ç: 'c',
  ğ: 'g',
  Ğ: 'g',
  ı: 'i',
  İ: 'i',
  ö: 'o',
  Ö: 'o',
  ş: 's',
  Ş: 's',
  ü: 'u',
  Ü: 'u',
};

/**
 * Başlıktan URL-dostu slug oluşturur.
 * Türkçe karakterleri ASCII karşılıklarına dönüştürür, özel karakterleri kaldırır, kebab-case yapar.
 */
export function generateSlug(title: string): string {
  let slug = title;

  // Turkish character conversion
  slug = slug.replace(
    /[çÇğĞıİöÖşŞüÜ]/g,
    (char) => TURKISH_CHAR_MAP[char] ?? char,
  );

  slug = slug.toLowerCase();

  // Remove special characters (keep only alphanumeric and spaces)
  slug = slug.replace(/[^a-z0-9\s]/g, '');

  // Replace spaces with hyphens
  slug = slug.replace(/\s+/g, '-');

  // Remove consecutive hyphens
  slug = slug.replace(/-+/g, '-');

  // Trim leading/trailing hyphens
  slug = slug.replace(/^-+|-+$/g, '');

  return slug;
}

/**
 * Slug benzersizliğini kontrol eder.
 * Çakışma varsa sonuna -1, -2, ... ekler.
 */
export async function ensureUniqueSlug(
  baseSlug: string,
  existingCheck: (slug: string) => Promise<boolean>,
): Promise<string> {
  const exists = await existingCheck(baseSlug);
  if (!exists) {
    return baseSlug;
  }

  let counter = 1;
  while (true) {
    const candidate = `${baseSlug}-${counter}`;
    const candidateExists = await existingCheck(candidate);
    if (!candidateExists) {
      return candidate;
    }
    counter++;
  }
}
