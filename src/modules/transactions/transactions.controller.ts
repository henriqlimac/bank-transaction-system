import { Controller, Post, Get, Param, Body, Query, UseGuards } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser, CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CreateTransferSchema, CreateTransferDto } from './dtos/create-transfer.schema';
import { ListTransactionsSchema, ListTransactionsDto } from './dtos/list-transactions.schema';

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  transfer(
    @CurrentUser() user: CurrentUserPayload,
    @Body(new ZodValidationPipe(CreateTransferSchema)) dto: CreateTransferDto,
  ) {
    return this.transactionsService.transfer(user.userId, dto);
  }

  @Get()
  listTransactions(
    @CurrentUser() user: CurrentUserPayload,
    @Query(new ZodValidationPipe(ListTransactionsSchema)) query: ListTransactionsDto,
  ) {
    return this.transactionsService.listTransactions(user.userId, query);
  }

  @Get(':id')
  getTransaction(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.transactionsService.getTransaction(id, user.userId);
  }
}
