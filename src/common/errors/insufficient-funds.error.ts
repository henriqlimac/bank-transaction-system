import { AppError } from './app-error';

export class InsufficientFundsError extends AppError {
  statusCode = 400;
  name = 'InsufficientFundsError';

  constructor() {
    super('Insufficient balance to complete the transfer');
  }
}
