import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { TransferCompletedEvent } from './transfer.event';

@Injectable()
export class TransferListener {
  private readonly logger = new Logger(TransferListener.name);

  @OnEvent('transaction.completed')
  handleTransferCompleted(event: TransferCompletedEvent) {
    this.logger.log(
      `Transfer completed: ${event.transactionId} | ` +
        `${event.senderAccountId} -> ${event.receiverAccountId} | ` +
        `amount: ${event.amount}`,
    );
  }
}
