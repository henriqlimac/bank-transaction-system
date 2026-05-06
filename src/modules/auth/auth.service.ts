import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { UsersRepository } from '../users/users.repository';
import { AccountsRepository } from '../accounts/accounts.repository';
import { InvalidCredentialsError } from '../../common/errors/invalid-credentials.error';
import { UserAlreadyExistsError } from '../../common/errors/user-already-exists.error';
import { RegisterDto } from './dtos/register.schema';
import { LoginDto } from './dtos/login.schema';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersRepo: UsersRepository,
    private readonly accountsRepo: AccountsRepository,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.usersRepo.findByEmail(dto.email);
    if (existing) throw new UserAlreadyExistsError();

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const accountNumber = await this.accountsRepo.generateUniqueAccountNumber();

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          fullName: dto.fullName,
          email: dto.email,
          number: dto.number,
          password: hashedPassword,
        },
      });

      await tx.account.create({
        data: {
          userId: created.id,
          accountNumber,
          balance: 0,
        },
      });

      return created;
    });

    const access_token = this.jwtService.sign({ sub: user.id, email: user.email });
    return { access_token };
  }

  async login(dto: LoginDto) {
    const user = await this.usersRepo.findByEmail(dto.email);
    if (!user) throw new InvalidCredentialsError();

    const passwordMatch = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatch) throw new InvalidCredentialsError();

    const access_token = this.jwtService.sign({ sub: user.id, email: user.email });
    return { access_token };
  }
}
