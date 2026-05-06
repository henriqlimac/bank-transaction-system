import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AccountsRepository } from '../accounts/accounts.repository';
import { PocketsRepository } from './pockets.repository';
import { AccountNotFoundError } from '../../common/errors/account-not-found.error';
import { PocketNotFoundError } from '../../common/errors/pocket-not-found.error';
import { InsufficientFundsError } from '../../common/errors/insufficient-funds.error';
import { InvalidAmountError } from '../../common/errors/invalid-amount.error';
import { CreatePocketDto } from './dtos/create-pocket.schema';
import { PocketOperationDto } from './dtos/pocket-operation.schema';

@Injectable()
export class PocketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accountsRepo: AccountsRepository,
    private readonly pocketsRepo: PocketsRepository,
  ) {}

  async create(userId: string, dto: CreatePocketDto) {
    const account = await this.accountsRepo.findByUserId(userId);
    if (!account) throw new AccountNotFoundError();

    return this.pocketsRepo.create(account.id, dto);
  }

  async list(userId: string) {
    const account = await this.accountsRepo.findByUserId(userId);
    if (!account) throw new AccountNotFoundError();

    return this.pocketsRepo.findAll(account.id);
  }

  async deposit(userId: string, pocketId: string, dto: PocketOperationDto) {
    const account = await this.accountsRepo.findByUserId(userId);
    if (!account) throw new AccountNotFoundError();

    const pocket = await this.pocketsRepo.findByIdAndAccountId(pocketId, account.id);
    if (!pocket) throw new PocketNotFoundError();

    if (dto.amount <= 0) throw new InvalidAmountError();
    if (account.balance.lessThan(dto.amount)) throw new InsufficientFundsError();

    return this.prisma.$transaction([
      this.prisma.account.update({
        where: { id: account.id },
        data: { balance: { decrement: dto.amount } },
      }),
      this.prisma.pocket.update({
        where: { id: pocket.id },
        data: { balance: { increment: dto.amount } },
      }),
    ]);
  }

  async withdraw(userId: string, pocketId: string, dto: PocketOperationDto) {
    const account = await this.accountsRepo.findByUserId(userId);
    if (!account) throw new AccountNotFoundError();

    const pocket = await this.pocketsRepo.findByIdAndAccountId(pocketId, account.id);
    if (!pocket) throw new PocketNotFoundError();

    if (dto.amount <= 0) throw new InvalidAmountError();
    if (pocket.balance.lessThan(dto.amount)) throw new InsufficientFundsError();

    return this.prisma.$transaction([
      this.prisma.pocket.update({
        where: { id: pocket.id },
        data: { balance: { decrement: dto.amount } },
      }),
      this.prisma.account.update({
        where: { id: account.id },
        data: { balance: { increment: dto.amount } },
      }),
    ]);
  }

  async delete(userId: string, pocketId: string) {
    const account = await this.accountsRepo.findByUserId(userId);
    if (!account) throw new AccountNotFoundError();

    const pocket = await this.pocketsRepo.findByIdAndAccountId(pocketId, account.id);
    if (!pocket) throw new PocketNotFoundError();

    if (pocket.balance.greaterThan(0)) {
      await this.prisma.$transaction([
        this.prisma.account.update({
          where: { id: account.id },
          data: { balance: { increment: pocket.balance } },
        }),
        this.prisma.pocket.delete({ where: { id: pocket.id } }),
      ]);
    } else {
      await this.pocketsRepo.delete(pocket.id);
    }
  }
}
