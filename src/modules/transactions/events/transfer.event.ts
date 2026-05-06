export class TransferCompletedEvent {
  constructor(
    public readonly transactionId: string,
    public readonly senderAccountId: string,
    public readonly receiverAccountId: string,
    public readonly amount: number,
  ) {}
}
