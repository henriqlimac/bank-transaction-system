import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PocketsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(accountId: string, data: { name: string; goal?: number }) {
    return this.prisma.pocket.create({
      data: { accountId, ...data },
    });
  }

  findAll(accountId: string) {
    return this.prisma.pocket.findMany({
      where: { accountId },
      orderBy: { createdAt: 'desc' },
    });
  }

  findByIdAndAccountId(id: string, accountId: string) {
    return this.prisma.pocket.findFirst({ where: { id, accountId } });
  }

  delete(id: string) {
    return this.prisma.pocket.delete({ where: { id } });
  }
}
