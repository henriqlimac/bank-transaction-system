import { AppError } from './app-error';

export class InvalidAmountError extends AppError {
  statusCode = 400;
  name = 'InvalidAmountError';

  constructor() {
    super('Transfer amount must be greater than zero');
  }
}
