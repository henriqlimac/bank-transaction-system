import { Test, TestingModule } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import supertest from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Bank Transfer System (e2e)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;

  const userA = {
    fullName: 'Alice Bank',
    email: `alice-${Date.now()}@test.com`,
    number: '11900000001',
    password: 'password123',
  };
  const userB = {
    fullName: 'Bob Bank',
    email: `bob-${Date.now()}@test.com`,
    number: '11900000002',
    password: 'password123',
  };

  let tokenA: string;
  let tokenB: string;
  let accountNumberA: string;
  let accountNumberB: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.transaction.deleteMany();
    await prisma.pocket.deleteMany();
    await prisma.account.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  describe('Auth flow', () => {
    it('registers user A', async () => {
      const res = await supertest(app.getHttpServer()).post('/auth/register').send(userA);
      expect(res.status).toBe(201);
      expect(res.body.access_token).toBeDefined();
      tokenA = res.body.access_token;
    });

    it('registers user B', async () => {
      const res = await supertest(app.getHttpServer()).post('/auth/register').send(userB);
      expect(res.status).toBe(201);
      tokenB = res.body.access_token;
    });

    it('returns 409 on duplicate registration', async () => {
      const res = await supertest(app.getHttpServer()).post('/auth/register').send(userA);
      expect(res.status).toBe(409);
    });

    it('logs in and returns token', async () => {
      const res = await supertest(app.getHttpServer())
        .post('/auth/login')
        .send({ email: userA.email, password: userA.password });
      expect(res.status).toBe(201);
      expect(res.body.access_token).toBeDefined();
    });

    it('returns 401 on wrong password', async () => {
      const res = await supertest(app.getHttpServer())
        .post('/auth/login')
        .send({ email: userA.email, password: 'wrong' });
      expect(res.status).toBe(401);
    });
  });

  describe('Account flow', () => {
    it('gets account for user A', async () => {
      const res = await supertest(app.getHttpServer())
        .get('/accounts/me')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(res.status).toBe(200);
      expect(res.body.accountNumber).toBeDefined();
      accountNumberA = res.body.accountNumber;
    });

    it('gets account for user B', async () => {
      const res = await supertest(app.getHttpServer())
        .get('/accounts/me')
        .set('Authorization', `Bearer ${tokenB}`);
      expect(res.status).toBe(200);
      accountNumberB = res.body.accountNumber;
    });
  });

  describe('Transfer flow', () => {
    it('seeds balance for user A via direct DB update', async () => {
      await prisma.account.update({
        where: { accountNumber: accountNumberA },
        data: { balance: 1000 },
      });
    });

    it('transfers 200 from A to B', async () => {
      const res = await supertest(app.getHttpServer())
        .post('/transactions')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ receiverAccountNumber: accountNumberB, amount: 200, description: 'Test transfer' });
      expect(res.status).toBe(201);
      expect(res.body.status).toBe('COMPLETED');
    });

    it('sender balance decreased by 200', async () => {
      const res = await supertest(app.getHttpServer())
        .get('/accounts/me')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(Number(res.body.balance)).toBe(800);
    });

    it('receiver balance increased by 200', async () => {
      const res = await supertest(app.getHttpServer())
        .get('/accounts/me')
        .set('Authorization', `Bearer ${tokenB}`);
      expect(Number(res.body.balance)).toBe(200);
    });

    it('both users see the transaction in their list', async () => {
      const resA = await supertest(app.getHttpServer())
        .get('/transactions')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(resA.status).toBe(200);
      expect(resA.body.length).toBeGreaterThan(0);

      const resB = await supertest(app.getHttpServer())
        .get('/transactions')
        .set('Authorization', `Bearer ${tokenB}`);
      expect(resB.status).toBe(200);
      expect(resB.body.length).toBeGreaterThan(0);
    });

    it('returns 400 on insufficient funds', async () => {
      const res = await supertest(app.getHttpServer())
        .post('/transactions')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ receiverAccountNumber: accountNumberB, amount: 99999 });
      expect(res.status).toBe(400);
    });

    it('returns 400 on same account transfer', async () => {
      const res = await supertest(app.getHttpServer())
        .post('/transactions')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ receiverAccountNumber: accountNumberA, amount: 50 });
      expect(res.status).toBe(400);
    });
  });

  describe('Pockets flow', () => {
    let pocketId: string;

    it('creates a pocket', async () => {
      const res = await supertest(app.getHttpServer())
        .post('/pockets')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ name: 'Vacation', goal: 500 });
      expect(res.status).toBe(201);
      expect(res.body.id).toBeDefined();
      pocketId = res.body.id;
    });

    it('deposits 100 into pocket', async () => {
      const res = await supertest(app.getHttpServer())
        .post(`/pockets/${pocketId}/deposit`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ amount: 100 });
      expect(res.status).toBe(201);
    });

    it('withdraws 50 from pocket', async () => {
      const res = await supertest(app.getHttpServer())
        .post(`/pockets/${pocketId}/withdraw`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ amount: 50 });
      expect(res.status).toBe(201);
    });

    it('deletes pocket (auto-withdraws remaining balance)', async () => {
      const res = await supertest(app.getHttpServer())
        .delete(`/pockets/${pocketId}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(res.status).toBe(200);
    });

    it('lists pockets (should be empty)', async () => {
      const res = await supertest(app.getHttpServer())
        .get('/pockets')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(0);
    });
  });
});
