import { AppError } from './app-error';

export class UnauthorizedError extends AppError {
  statusCode = 401;
  name = 'UnauthorizedError';

  constructor() {
    super('Invalid or expired token');
  }
}
