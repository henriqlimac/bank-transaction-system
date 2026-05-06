import { AppError } from './app-error';

export class PocketNotFoundError extends AppError {
  statusCode = 404;
  name = 'PocketNotFoundError';

  constructor() {
    super('Pocket not found');
  }
}
