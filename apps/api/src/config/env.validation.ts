import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsEmail,
  validateSync,
} from 'class-validator';
import { plainToInstance, Type } from 'class-transformer';

enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

enum LogLevel {
  Debug = 'debug',
  Info = 'info',
  Warn = 'warn',
  Error = 'error',
}

export class EnvironmentVariables {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsString()
  @IsNotEmpty()
  JWT_SECRET!: string;

  @IsString()
  @IsOptional()
  JWT_EXPIRES_IN: string = '15m';

  @IsString()
  @IsOptional()
  JWT_REFRESH_EXPIRES_IN: string = '7d';

  @IsEmail()
  SUPER_ADMIN_EMAIL!: string;

  @IsString()
  @IsNotEmpty()
  SUPER_ADMIN_PASSWORD!: string;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  PORT: number = 3000;

  @IsEnum(Environment)
  @IsOptional()
  NODE_ENV: Environment = Environment.Development;

  @IsString()
  @IsNotEmpty()
  CORS_ORIGINS!: string;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  THROTTLE_TTL: number = 60000;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  THROTTLE_LIMIT: number = 60;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  THROTTLE_LOGIN_LIMIT: number = 5;

  @IsEnum(LogLevel)
  @IsOptional()
  LOG_LEVEL: LogLevel = LogLevel.Debug;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  UPLOAD_MAX_FILE_SIZE: number = 10485760; // 10MB

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  UPLOAD_MAX_FILES_PER_APPLICATION: number = 5;

  @IsString()
  @IsOptional()
  UPLOAD_ALLOWED_MIME_TYPES: string = 'application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png';

  @IsString()
  @IsOptional()
  UPLOAD_STORAGE_PATH: string = './uploads/private/membership-applications';
}

export function validate(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const messages = errors
      .map((error) => {
        const constraints = error.constraints
          ? Object.values(error.constraints).join(', ')
          : 'unknown error';
        return `  - ${error.property}: ${constraints}`;
      })
      .join('\n');

    throw new Error(`Environment validation failed:\n${messages}`);
  }

  // Extra hardening: in production, refuse to boot with weak/default secrets.
  if (validatedConfig.NODE_ENV === Environment.Production) {
    const productionErrors = validateProductionSecrets(validatedConfig);
    if (productionErrors.length > 0) {
      throw new Error(
        `Production environment validation failed:\n${productionErrors
          .map((m) => `  - ${m}`)
          .join('\n')}`,
      );
    }
  }

  return validatedConfig;
}

/** Values that must never be used in production. */
const FORBIDDEN_SECRETS = new Set([
  'local-development-secret-change-before-production',
  'change-me-in-production',
  'changeme',
  'secret',
  'admin123456',
  'password',
]);

/**
 * Validates that security-critical secrets are not left at their development/default
 * values when running in production. Returns a list of human-readable error messages.
 */
function validateProductionSecrets(config: EnvironmentVariables): string[] {
  const errors: string[] = [];

  if (FORBIDDEN_SECRETS.has(config.JWT_SECRET) || config.JWT_SECRET.length < 32) {
    errors.push(
      'JWT_SECRET must be a strong, unique value of at least 32 characters in production',
    );
  }

  if (
    FORBIDDEN_SECRETS.has(config.SUPER_ADMIN_PASSWORD) ||
    config.SUPER_ADMIN_PASSWORD.length < 12
  ) {
    errors.push(
      'SUPER_ADMIN_PASSWORD must be a strong value of at least 12 characters in production',
    );
  }

  return errors;
}
