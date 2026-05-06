import { AppError } from './app-error';

export class SameAccountTransferError extends AppError {
  statusCode = 400;
  name = 'SameAccountTransferError';

  constructor() {
    super('Cannot transfer to the same account');
  }
}
