import { v4 as uuid } from 'uuid';
import { BadRequestException, Injectable } from '@nestjs/common';
import {
  S3Client,
  ListBucketsCommand,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
} from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';
import { MultipartFile } from '@fastify/multipart';

@Injectable()
export class S3Service {
  private s3Client: S3Client;
  private bucket = 'users-image';

  constructor(private configService: ConfigService) {
    this.s3Client = new S3Client({
      region: this.configService.get('AWS_REGION'),
      endpoint: this.configService.get('AWS_ENDPOINT'),
      credentials: {
        accessKeyId: this.configService.get<string>('aws.s3.credentials.access_key_id', ''),
        secretAccessKey: this.configService.get<string>('aws.s3.credentials.secret_access_key', ''),
      },
    });
  }

  async upload(data: MultipartFile, fileName: string) {
    const allowed = ['image/png', 'image/jpeg', 'image/webp'];
    const file = await data.toBuffer();
    const fileKey = `${uuid()}-${fileName}`;

    if (!allowed.includes(data.mimetype)) {
      throw new BadRequestException('Arquivo inválido');
    }

    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: fileKey,
        Body: file,
        ContentType: 'image/png',
      }),
    );

    return {
      message: 'Upload realizado',
    };
  }

  async get(fileName: string) {
    return this.s3Client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: fileName,
      }),
    );
  }

  async getAll() {
    return await this.s3Client.send(
      new ListObjectsV2Command({
        Bucket: this.bucket,
      }),
    );
  }

  async delete(fileName: string) {
    await this.s3Client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: fileName,
      }),
    );

    return {
      message: 'Arquivo deletado',
    };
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
