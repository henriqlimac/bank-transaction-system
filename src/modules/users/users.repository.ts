import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  createUser(cognitoId: string, email: string) {
    return this.prisma.user.create({
      data: {
        cognitoId,
        email,
      },
    });
  }

  findUserByCognitoId(cognitoId: string) {
    return this.prisma.user.findUnique({ where: { cognitoId } });
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        fullName: true,
        email: true,
        number: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  update(id: string, data: { fullName?: string; number?: string }) {
    return this.prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        fullName: true,
        email: true,
        number: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }
}
