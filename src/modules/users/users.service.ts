import { Injectable } from '@nestjs/common';
import { UsersRepository } from './users.repository';
import { AccountNotFoundError } from '../../common/errors/account-not-found.error';
import { UpdateUserDto } from './dtos/update-user.schema';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepo: UsersRepository) {}

  async createUser(cognitoId: string, email: string) {
    return this.usersRepo.createUser(cognitoId, email);
  }

  async getUserByCognitoId(cognitoId: string) {
    return this.usersRepo.findUserByCognitoId(cognitoId);
  }

  async getMe(userId: string) {
    const user = await this.usersRepo.findById(userId);
    if (!user) throw new AccountNotFoundError();
    return user;
  }

  async updateMe(userId: string, dto: UpdateUserDto) {
    return this.usersRepo.update(userId, dto);
  }
}
