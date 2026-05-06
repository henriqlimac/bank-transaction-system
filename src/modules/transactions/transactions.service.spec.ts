import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Prisma } from '@prisma/client';
import { TransactionsService } from './transactions.service';
import { TransactionsRepository } from './transactions.repository';
import { AccountsRepository } from '../accounts/accounts.repository';
import { PrismaService } from '../../prisma/prisma.service';
import { AccountNotFoundError } from '../../common/errors/account-not-found.error';
import { InsufficientFundsError } from '../../common/errors/insufficient-funds.error';
import { SameAccountTransferError } from '../../common/errors/same-account-transfer.error';
import { InvalidAmountError } from '../../common/errors/invalid-amount.error';

const makeAccount = (id: string, userId: string, balance: string) => ({
  id,
  userId,
  accountNumber: `1000000${id}`,
  balance: new Prisma.Decimal(balance),
  createdAt: new Date(),
  updatedAt: new Date(),
});

const senderAccount = makeAccount('acc-sender', 'user-1', '500.00');
const receiverAccount = makeAccount('acc-receiver', 'user-2', '100.00');

const mockTransaction = {
  id: 'tx-1',
  senderAccountId: senderAccount.id,
  receiverAccountId: receiverAccount.id,
  amount: new Prisma.Decimal('100.00'),
  description: null,
  status: 'COMPLETED',
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('TransactionsService', () => {
  let service: TransactionsService;
  let accountsRepo: jest.Mocked<AccountsRepository>;
  let prisma: jest.Mocked<PrismaService>;
  let eventEmitter: jest.Mocked<EventEmitter2>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        {
          provide: AccountsRepository,
          useValue: {
            findByUserId: jest.fn(),
            findByAccountNumber: jest.fn(),
          },
        },
        {
          provide: TransactionsRepository,
          useValue: { findById: jest.fn(), findBySenderOrReceiver: jest.fn() },
        },
        {
          provide: PrismaService,
          useValue: { $transaction: jest.fn() },
        },
        {
          provide: EventEmitter2,
          useValue: { emit: jest.fn() },
        },
      ],
    }).compile();

    service = module.get(TransactionsService);
    accountsRepo = module.get(AccountsRepository);
    prisma = module.get(PrismaService);
    eventEmitter = module.get(EventEmitter2);
  });

  const buildTransferTx = () => {
    prisma.$transaction.mockImplementation(async (cb: any) => {
      const tx = {
        transaction: {
          create: jest.fn().mockResolvedValue(mockTransaction),
          update: jest.fn().mockResolvedValue(mockTransaction),
        },
        account: { update: jest.fn().mockResolvedValue({}) },
      };
      return cb(tx);
    });
  };

  describe('transfer', () => {
    const dto = { receiverAccountNumber: receiverAccount.accountNumber, amount: 100, description: undefined };

    it('completes transfer and emits event', async () => {
      accountsRepo.findByUserId.mockResolvedValue(senderAccount as any);
      accountsRepo.findByAccountNumber.mockResolvedValue(receiverAccount as any);
      buildTransferTx();

      const result = await service.transfer('user-1', dto);

      expect(result).toBeDefined();
      expect(eventEmitter.emit).toHaveBeenCalledWith('transaction.completed', expect.any(Object));
    });

    it('throws AccountNotFoundError when sender has no account', async () => {
      accountsRepo.findByUserId.mockResolvedValue(null);

      await expect(service.transfer('user-1', dto)).rejects.toThrow(AccountNotFoundError);
    });

    it('throws AccountNotFoundError when receiver not found', async () => {
      accountsRepo.findByUserId.mockResolvedValue(senderAccount as any);
      accountsRepo.findByAccountNumber.mockResolvedValue(null);

      await expect(service.transfer('user-1', dto)).rejects.toThrow(AccountNotFoundError);
    });

    it('throws SameAccountTransferError when sending to own account', async () => {
      accountsRepo.findByUserId.mockResolvedValue(senderAccount as any);
      accountsRepo.findByAccountNumber.mockResolvedValue(senderAccount as any);

      await expect(service.transfer('user-1', dto)).rejects.toThrow(SameAccountTransferError);
    });

    it('throws InvalidAmountError for zero amount', async () => {
      accountsRepo.findByUserId.mockResolvedValue(senderAccount as any);
      accountsRepo.findByAccountNumber.mockResolvedValue(receiverAccount as any);

      await expect(service.transfer('user-1', { ...dto, amount: 0 })).rejects.toThrow(
        InvalidAmountError,
      );
    });

    it('throws InsufficientFundsError when balance is too low', async () => {
      accountsRepo.findByUserId.mockResolvedValue(senderAccount as any);
      accountsRepo.findByAccountNumber.mockResolvedValue(receiverAccount as any);

      await expect(service.transfer('user-1', { ...dto, amount: 9999 })).rejects.toThrow(
        InsufficientFundsError,
      );
    });
  });
});
