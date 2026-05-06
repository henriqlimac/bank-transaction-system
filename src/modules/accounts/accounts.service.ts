import { Injectable } from '@nestjs/common';
import { AccountsRepository } from './accounts.repository';
import { AccountNotFoundError } from '../../common/errors/account-not-found.error';

@Injectable()
export class AccountsService {
  constructor(private readonly accountsRepo: AccountsRepository) {}

  async getMyAccount(userId: string) {
    const account = await this.accountsRepo.findByUserId(userId);
    if (!account) throw new AccountNotFoundError();
    return account;
  }
}
