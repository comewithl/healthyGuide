/** Custom error class for the application */
export class AppError extends Error {
  readonly code: string;
  readonly context?: Record<string, unknown>;

  constructor(message: string, code: string, context?: Record<string, unknown>) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.context = context;
  }
}

/** Create an error with standard format */
export function createError(message: string, code: string, context?: Record<string, unknown>): AppError {
  return new AppError(message, code, context);
}
