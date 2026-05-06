import { Module } from '@nestjs/common';
import { PocketsController } from './pockets.controller';
import { PocketsService } from './pockets.service';
import { PocketsRepository } from './pockets.repository';
import { AccountsModule } from '../accounts/accounts.module';

@Module({
  imports: [AccountsModule],
  controllers: [PocketsController],
  providers: [PocketsService, PocketsRepository],
})
export class PocketsModule {}
