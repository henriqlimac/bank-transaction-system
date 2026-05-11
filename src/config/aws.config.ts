import { registerAs } from '@nestjs/config';

export default registerAs('aws', () => ({
  s3: {
    endpoint: process.env.AWS_S3_ENDPOINT,
    region: process.env.AWS_REGION,
    credentials: {
      access_key_id: process.env.AWS_ACCESS_KEY_ID,
      secret_access_key: process.env.AWS_SECRET_ACCESS_KEY,
    },
    forcePathStyle: true,
  },
}));
