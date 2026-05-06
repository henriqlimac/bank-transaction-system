import { AppError } from './app-error';
import { ZodIssue } from 'zod';

export class ValidationError extends AppError {
  statusCode = 400;
  name = 'ValidationError';
  issues: ZodIssue[];

  constructor(issues: ZodIssue[]) {
    super(issues.map((e) => `${e.path.join('.')}: ${e.message}`).join(', '));
    this.issues = issues;
  }
}
