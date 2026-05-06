import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class TransactionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.transaction.findUnique({
      where: { id },
      include: {
        senderAccount: { include: { user: { select: { fullName: true, email: true } } } },
        receiverAccount: { include: { user: { select: { fullName: true, email: true } } } },
      },
    });
  }

  findBySenderOrReceiver(accountId: string, page: number, limit: number) {
    return this.prisma.transaction.findMany({
      where: {
        OR: [{ senderAccountId: accountId }, { receiverAccountId: accountId }],
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        senderAccount: { include: { user: { select: { fullName: true, email: true } } } },
        receiverAccount: { include: { user: { select: { fullName: true, email: true } } } },
      },
    });
  }
}
