import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { UsersRepository } from '../users/users.repository';
import { AccountsRepository } from '../accounts/accounts.repository';
import { PrismaService } from '../../prisma/prisma.service';
import { UserAlreadyExistsError } from '../../common/errors/user-already-exists.error';
import { InvalidCredentialsError } from '../../common/errors/invalid-credentials.error';

jest.mock('bcrypt');

const mockUser = {
  id: 'user-1',
  fullName: 'Alice',
  email: 'alice@example.com',
  number: '11999999999',
  password: 'hashed-password',
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockAccount = {
  id: 'account-1',
  userId: 'user-1',
  accountNumber: '12345678',
  balance: 0,
};

describe('AuthService', () => {
  let service: AuthService;
  let usersRepo: jest.Mocked<UsersRepository>;
  let accountsRepo: jest.Mocked<AccountsRepository>;
  let prisma: jest.Mocked<PrismaService>;
  let jwtService: jest.Mocked<JwtService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersRepository,
          useValue: { findByEmail: jest.fn(), create: jest.fn() },
        },
        {
          provide: AccountsRepository,
          useValue: {
            generateUniqueAccountNumber: jest.fn().mockResolvedValue('12345678'),
            create: jest.fn(),
          },
        },
        {
          provide: PrismaService,
          useValue: { $transaction: jest.fn() },
        },
        {
          provide: JwtService,
          useValue: { sign: jest.fn().mockReturnValue('mock-token') },
        },
      ],
    }).compile();

    service = module.get(AuthService);
    usersRepo = module.get(UsersRepository);
    accountsRepo = module.get(AccountsRepository);
    prisma = module.get(PrismaService);
    jwtService = module.get(JwtService);
  });

  describe('register', () => {
    const dto = {
      fullName: 'Alice',
      email: 'alice@example.com',
      number: '11999999999',
      password: 'secret123',
    };

    it('creates user and account and returns access_token', async () => {
      usersRepo.findByEmail.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');
      prisma.$transaction.mockImplementation(async (cb: any) => {
        const tx = {
          user: { create: jest.fn().mockResolvedValue(mockUser) },
          account: { create: jest.fn().mockResolvedValue(mockAccount) },
        };
        return cb(tx);
      });

      const result = await service.register(dto);

      expect(result).toEqual({ access_token: 'mock-token' });
      expect(usersRepo.findByEmail).toHaveBeenCalledWith(dto.email);
      expect(jwtService.sign).toHaveBeenCalledWith({ sub: mockUser.id, email: mockUser.email });
    });

    it('throws UserAlreadyExistsError when email is taken', async () => {
      usersRepo.findByEmail.mockResolvedValue(mockUser as any);

      await expect(service.register(dto)).rejects.toThrow(UserAlreadyExistsError);
    });
  });

  describe('login', () => {
    const dto = { email: 'alice@example.com', password: 'secret123' };

    it('returns access_token on valid credentials', async () => {
      usersRepo.findByEmail.mockResolvedValue(mockUser as any);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.login(dto);

      expect(result).toEqual({ access_token: 'mock-token' });
    });

    it('throws InvalidCredentialsError when user not found', async () => {
      usersRepo.findByEmail.mockResolvedValue(null);

      await expect(service.login(dto)).rejects.toThrow(InvalidCredentialsError);
    });

    it('throws InvalidCredentialsError on wrong password', async () => {
      usersRepo.findByEmail.mockResolvedValue(mockUser as any);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login(dto)).rejects.toThrow(InvalidCredentialsError);
    });
  });
});
