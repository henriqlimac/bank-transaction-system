import { Controller, Post, Get, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { PocketsService } from './pockets.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser, CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CreatePocketSchema, CreatePocketDto } from './dtos/create-pocket.schema';
import { PocketOperationSchema, PocketOperationDto } from './dtos/pocket-operation.schema';

@Controller('pockets')
@UseGuards(JwtAuthGuard)
export class PocketsController {
  constructor(private readonly pocketsService: PocketsService) {}

  @Post()
  create(
    @CurrentUser() user: CurrentUserPayload,
    @Body(new ZodValidationPipe(CreatePocketSchema)) dto: CreatePocketDto,
  ) {
    return this.pocketsService.create(user.userId, dto);
  }

  @Get()
  list(@CurrentUser() user: CurrentUserPayload) {
    return this.pocketsService.list(user.userId);
  }

  @Post(':id/deposit')
  deposit(
    @CurrentUser() user: CurrentUserPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(PocketOperationSchema)) dto: PocketOperationDto,
  ) {
    return this.pocketsService.deposit(user.userId, id, dto);
  }

  @Post(':id/withdraw')
  withdraw(
    @CurrentUser() user: CurrentUserPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(PocketOperationSchema)) dto: PocketOperationDto,
  ) {
    return this.pocketsService.withdraw(user.userId, id, dto);
  }

  @Delete(':id')
  delete(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.pocketsService.delete(user.userId, id);
  }
}
