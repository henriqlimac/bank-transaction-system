import { AppError } from './app-error';

export class PocketNotEmptyError extends AppError {
  statusCode = 400;
  name = 'PocketNotEmptyError';

  constructor() {
    super('Pocket still has balance; withdraw first or force delete');
  }
}
