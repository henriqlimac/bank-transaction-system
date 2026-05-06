import { AppError } from './app-error';

export class AccountNotFoundError extends AppError {
  statusCode = 404;
  name = 'AccountNotFoundError';

  constructor() {
    super('Account not found');
  }
}
