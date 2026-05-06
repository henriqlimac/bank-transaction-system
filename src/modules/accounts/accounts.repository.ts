import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AccountsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(userId: string) {
    return this.prisma.account.findUnique({ where: { userId } });
  }

  findByAccountNumber(accountNumber: string) {
    return this.prisma.account.findUnique({ where: { accountNumber } });
  }

  async generateUniqueAccountNumber(): Promise<string> {
    let accountNumber: string;
    let exists = true;

    do {
      accountNumber = Math.floor(10000000 + Math.random() * 90000000).toString();
      const existing = await this.prisma.account.findUnique({ where: { accountNumber } });
      exists = !!existing;
    } while (exists);

    return accountNumber;
  }
}
