import { generateSlug, ensureUniqueSlug } from './slug.util';

describe('generateSlug', () => {
  it('should convert a simple title to kebab-case', () => {
    expect(generateSlug('Hello World')).toBe('hello-world');
  });

  it('should convert Turkish characters to ASCII equivalents', () => {
    expect(generateSlug('Çağdaş Öğretim Şekli')).toBe('cagdas-ogretim-sekli');
  });

  it('should handle all Turkish special characters', () => {
    expect(generateSlug('çÇğĞıİöÖşŞüÜ')).toBe('ccggiioossuu');
  });

  it('should remove special characters', () => {
    expect(generateSlug('Hello! @World# $2024')).toBe('hello-world-2024');
  });

  it('should collapse multiple spaces into a single hyphen', () => {
    expect(generateSlug('Hello    World')).toBe('hello-world');
  });

  it('should trim leading and trailing hyphens', () => {
    expect(generateSlug('  Hello World  ')).toBe('hello-world');
  });

  it('should handle empty string', () => {
    expect(generateSlug('')).toBe('');
  });

  it('should handle string with only special characters', () => {
    expect(generateSlug('!@#$%^&*()')).toBe('');
  });

  it('should produce the same slug for the same input (deterministic)', () => {
    const title = 'Yıllık Konferans 2026';
    expect(generateSlug(title)).toBe(generateSlug(title));
  });

  it('should handle mixed Turkish and English text', () => {
    expect(generateSlug('İstanbul Conference 2026')).toBe(
      'istanbul-conference-2026',
    );
  });

  it('should remove consecutive hyphens from special char sequences', () => {
    expect(generateSlug('hello---world')).toBe('helloworld');
  });
});

describe('ensureUniqueSlug', () => {
  it('should return the base slug when it does not exist', async () => {
    const check = jest.fn().mockResolvedValue(false);
    const result = await ensureUniqueSlug('hello-world', check);

    expect(result).toBe('hello-world');
    expect(check).toHaveBeenCalledTimes(1);
    expect(check).toHaveBeenCalledWith('hello-world');
  });

  it('should append -1 when base slug exists', async () => {
    const check = jest
      .fn()
      .mockResolvedValueOnce(true) // 'hello-world' exists
      .mockResolvedValueOnce(false); // 'hello-world-1' does not exist

    const result = await ensureUniqueSlug('hello-world', check);

    expect(result).toBe('hello-world-1');
    expect(check).toHaveBeenCalledTimes(2);
  });

  it('should increment counter until a unique slug is found', async () => {
    const check = jest
      .fn()
      .mockResolvedValueOnce(true) // 'test' exists
      .mockResolvedValueOnce(true) // 'test-1' exists
      .mockResolvedValueOnce(true) // 'test-2' exists
      .mockResolvedValueOnce(false); // 'test-3' does not exist

    const result = await ensureUniqueSlug('test', check);

    expect(result).toBe('test-3');
    expect(check).toHaveBeenCalledTimes(4);
  });
});
