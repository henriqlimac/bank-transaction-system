import { AppError } from './app-error';

export class UserAlreadyExistsError extends AppError {
  statusCode = 409;
  name = 'UserAlreadyExistsError';

  constructor() {
    super('A user with this email already exists');
  }
}
