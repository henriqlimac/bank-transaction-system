import { Injectable } from '@nestjs/common';
import { S3Client, ListBucketsCommand } from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class S3Service {
  private s3Client: S3Client;

  constructor(private configService: ConfigService) {
    this.s3Client = new S3Client({
      region: this.configService.get('aws.s3.region'),
      endpoint: this.configService.get('aws.s3.endpoint'),
      forcePathStyle: this.configService.get('aws.s3.forcePathStyle'),
      credentials: {
        accessKeyId: this.configService.get<string>('aws.s3.credentials.access_key_id', ''),
        secretAccessKey: this.configService.get<string>('aws.s3.credentials.secret_access_key', ''),
      },
    });
  }

  async listBuckets() {
    try {
      const data = await this.s3Client.send(new ListBucketsCommand({}));

      return data.Buckets;
    } catch (err) {
      console.error('Erro ao conectar no MiniStack:', err);
      throw err;
    }
  }
}
