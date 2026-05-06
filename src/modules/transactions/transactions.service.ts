import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../prisma/prisma.service';
import { AccountsRepository } from '../accounts/accounts.repository';
import { TransactionsRepository } from './transactions.repository';
import { AccountNotFoundError } from '../../common/errors/account-not-found.error';
import { InsufficientFundsError } from '../../common/errors/insufficient-funds.error';
import { SameAccountTransferError } from '../../common/errors/same-account-transfer.error';
import { InvalidAmountError } from '../../common/errors/invalid-amount.error';
import { UnauthorizedError } from '../../common/errors/unauthorized.error';
import { CreateTransferDto } from './dtos/create-transfer.schema';
import { ListTransactionsDto } from './dtos/list-transactions.schema';
import { TransferCompletedEvent } from './events/transfer.event';

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accountsRepo: AccountsRepository,
    private readonly transactionsRepo: TransactionsRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async transfer(userId: string, dto: CreateTransferDto) {
    const senderAccount = await this.accountsRepo.findByUserId(userId);
    if (!senderAccount) throw new AccountNotFoundError();

    const receiverAccount = await this.accountsRepo.findByAccountNumber(
      dto.receiverAccountNumber,
    );
    if (!receiverAccount) throw new AccountNotFoundError();

    if (senderAccount.id === receiverAccount.id) throw new SameAccountTransferError();

    if (dto.amount <= 0) throw new InvalidAmountError();

    if (senderAccount.balance.lessThan(dto.amount)) throw new InsufficientFundsError();

    const transaction = await this.prisma.$transaction(async (tx) => {
      const txRecord = await tx.transaction.create({
        data: {
          senderAccountId: senderAccount.id,
          receiverAccountId: receiverAccount.id,
          amount: dto.amount,
          description: dto.description,
          status: 'PENDING',
        },
      });

      await tx.account.update({
        where: { id: senderAccount.id },
        data: { balance: { decrement: dto.amount } },
      });

      await tx.account.update({
        where: { id: receiverAccount.id },
        data: { balance: { increment: dto.amount } },
      });

      return tx.transaction.update({
        where: { id: txRecord.id },
        data: { status: 'COMPLETED' },
      });
    });

    this.eventEmitter.emit(
      'transaction.completed',
      new TransferCompletedEvent(
        transaction.id,
        senderAccount.id,
        receiverAccount.id,
        dto.amount,
      ),
    );

    return transaction;
  }

  async listTransactions(userId: string, dto: ListTransactionsDto) {
    const account = await this.accountsRepo.findByUserId(userId);
    if (!account) throw new AccountNotFoundError();

    return this.transactionsRepo.findBySenderOrReceiver(account.id, dto.page, dto.limit);
  }

  async getTransaction(transactionId: string, userId: string) {
    const account = await this.accountsRepo.findByUserId(userId);
    if (!account) throw new AccountNotFoundError();

    const transaction = await this.transactionsRepo.findById(transactionId);
    if (!transaction) throw new AccountNotFoundError();

    const isParticipant =
      transaction.senderAccountId === account.id ||
      transaction.receiverAccountId === account.id;

    if (!isParticipant) throw new UnauthorizedError();

    return transaction;
  }
}
