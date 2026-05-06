import { AppError } from './app-error';

export class InvalidCredentialsError extends AppError {
  statusCode = 401;
  name = 'InvalidCredentialsError';

  constructor() {
    super('Invalid email or password');
  }
}
