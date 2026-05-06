import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { PocketsService } from './pockets.service';
import { PocketsRepository } from './pockets.repository';
import { AccountsRepository } from '../accounts/accounts.repository';
import { PrismaService } from '../../prisma/prisma.service';
import { AccountNotFoundError } from '../../common/errors/account-not-found.error';
import { PocketNotFoundError } from '../../common/errors/pocket-not-found.error';
import { InsufficientFundsError } from '../../common/errors/insufficient-funds.error';

const mockAccount = {
  id: 'acc-1',
  userId: 'user-1',
  accountNumber: '12345678',
  balance: new Prisma.Decimal('500.00'),
  createdAt: new Date(),
  updatedAt: new Date(),
};

const makePocket = (balance: string) => ({
  id: 'pocket-1',
  accountId: 'acc-1',
  name: 'Vacation',
  balance: new Prisma.Decimal(balance),
  goal: null,
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe('PocketsService', () => {
  let service: PocketsService;
  let accountsRepo: jest.Mocked<AccountsRepository>;
  let pocketsRepo: jest.Mocked<PocketsRepository>;
  let prisma: jest.Mocked<PrismaService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PocketsService,
        {
          provide: AccountsRepository,
          useValue: { findByUserId: jest.fn() },
        },
        {
          provide: PocketsRepository,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findByIdAndAccountId: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            $transaction: jest.fn(),
            account: { update: jest.fn() },
            pocket: { update: jest.fn(), delete: jest.fn() },
          },
        },
      ],
    }).compile();

    service = module.get(PocketsService);
    accountsRepo = module.get(AccountsRepository);
    pocketsRepo = module.get(PocketsRepository);
    prisma = module.get(PrismaService);
  });

  describe('deposit', () => {
    it('moves money from account to pocket', async () => {
      accountsRepo.findByUserId.mockResolvedValue(mockAccount as any);
      pocketsRepo.findByIdAndAccountId.mockResolvedValue(makePocket('0') as any);
      prisma.$transaction.mockResolvedValue([{}, {}] as any);

      await service.deposit('user-1', 'pocket-1', { amount: 100 });

      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('throws AccountNotFoundError when no account', async () => {
      accountsRepo.findByUserId.mockResolvedValue(null);

      await expect(service.deposit('user-1', 'pocket-1', { amount: 100 })).rejects.toThrow(
        AccountNotFoundError,
      );
    });

    it('throws PocketNotFoundError for unknown pocket', async () => {
      accountsRepo.findByUserId.mockResolvedValue(mockAccount as any);
      pocketsRepo.findByIdAndAccountId.mockResolvedValue(null);

      await expect(service.deposit('user-1', 'pocket-1', { amount: 100 })).rejects.toThrow(
        PocketNotFoundError,
      );
    });

    it('throws InsufficientFundsError when account balance is too low', async () => {
      accountsRepo.findByUserId.mockResolvedValue(mockAccount as any);
      pocketsRepo.findByIdAndAccountId.mockResolvedValue(makePocket('0') as any);

      await expect(service.deposit('user-1', 'pocket-1', { amount: 9999 })).rejects.toThrow(
        InsufficientFundsError,
      );
    });
  });

  describe('withdraw', () => {
    it('moves money from pocket to account', async () => {
      accountsRepo.findByUserId.mockResolvedValue(mockAccount as any);
      pocketsRepo.findByIdAndAccountId.mockResolvedValue(makePocket('200.00') as any);
      prisma.$transaction.mockResolvedValue([{}, {}] as any);

      await service.withdraw('user-1', 'pocket-1', { amount: 50 });

      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('throws InsufficientFundsError when pocket balance is too low', async () => {
      accountsRepo.findByUserId.mockResolvedValue(mockAccount as any);
      pocketsRepo.findByIdAndAccountId.mockResolvedValue(makePocket('10.00') as any);

      await expect(service.withdraw('user-1', 'pocket-1', { amount: 100 })).rejects.toThrow(
        InsufficientFundsError,
      );
    });
  });

  describe('delete', () => {
    it('deletes empty pocket directly', async () => {
      accountsRepo.findByUserId.mockResolvedValue(mockAccount as any);
      pocketsRepo.findByIdAndAccountId.mockResolvedValue(makePocket('0') as any);

      await service.delete('user-1', 'pocket-1');

      expect(pocketsRepo.delete).toHaveBeenCalledWith('pocket-1');
    });

    it('auto-withdraws remaining balance before deleting pocket', async () => {
      accountsRepo.findByUserId.mockResolvedValue(mockAccount as any);
      pocketsRepo.findByIdAndAccountId.mockResolvedValue(makePocket('150.00') as any);
      prisma.$transaction.mockResolvedValue([{}, {}] as any);

      await service.delete('user-1', 'pocket-1');

      expect(prisma.$transaction).toHaveBeenCalled();
      expect(pocketsRepo.delete).not.toHaveBeenCalled();
    });
  });
});
