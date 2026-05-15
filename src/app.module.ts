import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { AccountsModule } from './modules/accounts/accounts.module';
import { TransactionsModule } from './modules/transactions/transactions.module';
import { PocketsModule } from './modules/pockets/pockets.module';
import envConfig from './config/env.config';
import { S3Module } from './modules/storage/storage.module';
import awsConfig from './config/aws.config';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [envConfig, awsConfig] }),
    EventEmitterModule.forRoot(),
    PrismaModule,
    AuthModule,
    UsersModule,
    AccountsModule,
    TransactionsModule,
    PocketsModule,
    S3Module,
  ],
})
export class AppModule {}
