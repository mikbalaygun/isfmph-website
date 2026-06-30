import 'reflect-metadata';
import { validate, EnvironmentVariables } from './env.validation';

const validEnv: Record<string, unknown> = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/testdb',
  JWT_SECRET: 'super-secret-key',
  SUPER_ADMIN_EMAIL: 'admin@example.com',
  SUPER_ADMIN_PASSWORD: 'strongpassword',
  CORS_ORIGINS: 'http://localhost:5173',
};

describe('validate (env.validation)', () => {
  it('should return validated config when all required vars are present', () => {
    const result = validate({ ...validEnv });

    expect(result).toBeInstanceOf(EnvironmentVariables);
    expect(result.DATABASE_URL).toBe(validEnv.DATABASE_URL);
    expect(result.JWT_SECRET).toBe(validEnv.JWT_SECRET);
    expect(result.SUPER_ADMIN_EMAIL).toBe(validEnv.SUPER_ADMIN_EMAIL);
    expect(result.CORS_ORIGINS).toBe(validEnv.CORS_ORIGINS);
  });

  it('should apply defaults for optional variables', () => {
    const result = validate({ ...validEnv });

    expect(result.JWT_EXPIRES_IN).toBe('15m');
    expect(result.JWT_REFRESH_EXPIRES_IN).toBe('7d');
    expect(result.PORT).toBe(3000);
    expect(result.NODE_ENV).toBe('development');
    expect(result.THROTTLE_TTL).toBe(60000);
    expect(result.THROTTLE_LIMIT).toBe(60);
    expect(result.THROTTLE_LOGIN_LIMIT).toBe(5);
    expect(result.LOG_LEVEL).toBe('debug');
  });

  it('should accept valid overrides for optional variables', () => {
    const result = validate({
      ...validEnv,
      // Production mode enforces strong secrets (see guard tests below).
      JWT_SECRET: 'a'.repeat(48),
      SUPER_ADMIN_PASSWORD: 'a-strong-admin-password',
      PORT: '8080',
      NODE_ENV: 'production',
      LOG_LEVEL: 'error',
      THROTTLE_TTL: '30000',
      THROTTLE_LIMIT: '100',
      THROTTLE_LOGIN_LIMIT: '3',
      JWT_EXPIRES_IN: '30m',
      JWT_REFRESH_EXPIRES_IN: '14d',
    });

    expect(result.PORT).toBe(8080);
    expect(result.NODE_ENV).toBe('production');
    expect(result.LOG_LEVEL).toBe('error');
    expect(result.THROTTLE_TTL).toBe(30000);
    expect(result.THROTTLE_LIMIT).toBe(100);
    expect(result.THROTTLE_LOGIN_LIMIT).toBe(3);
    expect(result.JWT_EXPIRES_IN).toBe('30m');
    expect(result.JWT_REFRESH_EXPIRES_IN).toBe('14d');
  });

  describe('production secret hardening', () => {
    const prodEnv = {
      ...validEnv,
      NODE_ENV: 'production',
      JWT_SECRET: 'x'.repeat(48),
      SUPER_ADMIN_PASSWORD: 'a-strong-admin-password',
    };

    it('should accept strong secrets in production', () => {
      const result = validate({ ...prodEnv });
      expect(result.NODE_ENV).toBe('production');
    });

    it('should reject a short JWT_SECRET in production', () => {
      expect(() =>
        validate({ ...prodEnv, JWT_SECRET: 'too-short' }),
      ).toThrow('Production environment validation failed');
    });

    it('should reject a known default JWT_SECRET in production', () => {
      expect(() =>
        validate({ ...prodEnv, JWT_SECRET: 'change-me-in-production' }),
      ).toThrow('Production environment validation failed');
    });

    it('should reject a weak SUPER_ADMIN_PASSWORD in production', () => {
      expect(() =>
        validate({ ...prodEnv, SUPER_ADMIN_PASSWORD: 'admin123456' }),
      ).toThrow('Production environment validation failed');
    });

    it('should allow weak dev secrets when NODE_ENV is not production', () => {
      const result = validate({
        ...validEnv,
        NODE_ENV: 'development',
        JWT_SECRET: 'change-me-in-production',
        SUPER_ADMIN_PASSWORD: 'admin123456',
      });
      expect(result.NODE_ENV).toBe('development');
    });
  });

  it('should throw when DATABASE_URL is missing', () => {
    const { DATABASE_URL, ...env } = validEnv;
    expect(() => validate(env)).toThrow('Environment validation failed');
  });

  it('should throw when JWT_SECRET is missing', () => {
    const { JWT_SECRET, ...env } = validEnv;
    expect(() => validate(env)).toThrow('Environment validation failed');
  });

  it('should throw when SUPER_ADMIN_EMAIL is invalid', () => {
    expect(() => validate({ ...validEnv, SUPER_ADMIN_EMAIL: 'not-an-email' })).toThrow(
      'Environment validation failed',
    );
  });

  it('should throw when CORS_ORIGINS is missing', () => {
    const { CORS_ORIGINS, ...env } = validEnv;
    expect(() => validate(env)).toThrow('Environment validation failed');
  });

  it('should throw when NODE_ENV has invalid value', () => {
    expect(() => validate({ ...validEnv, NODE_ENV: 'staging' })).toThrow(
      'Environment validation failed',
    );
  });

  it('should throw when LOG_LEVEL has invalid value', () => {
    expect(() => validate({ ...validEnv, LOG_LEVEL: 'verbose' })).toThrow(
      'Environment validation failed',
    );
  });
});
