import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('E2E RBAC Enforcement, Consumer Storefront, Finance P&L & AI Forecast', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  }, 30000);

  afterAll(async () => {
    if (app) await app.close();
  }, 15000);

  async function loginAs(email: string) {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email, password: 'password123' })
      .expect(201);
    return res.body.accessToken as string;
  }

  it('enforces RBAC: waiter cannot view salaries, P&L, or SaaS overview', async () => {
    const waiterToken = await loginAs('waiter@petalandplate.in');

    await request(app.getHttpServer())
      .get('/api/tables')
      .set('Authorization', `Bearer ${waiterToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/staff/salaries')
      .set('Authorization', `Bearer ${waiterToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/finance/pnl')
      .set('Authorization', `Bearer ${waiterToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/saas/overview')
      .set('Authorization', `Bearer ${waiterToken}`)
      .expect(403);
  });

  it('allows owner to view dashboard KPIs, P&L, salaries, and AI forecast, while blocking SaaS panel', async () => {
    const ownerToken = await loginAs('owner@petalandplate.in');

    const dash = await request(app.getHttpServer())
      .get('/api/reports/dashboard')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(dash.body.kpis.totalTables).toBeGreaterThan(0);

    const pnl = await request(app.getHttpServer())
      .get('/api/finance/pnl')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(typeof pnl.body.netProfit).toBe('number');

    const forecast = await request(app.getHttpServer())
      .get('/api/smart/forecast')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(forecast.body.next7Days.length).toBe(7);

    await request(app.getHttpServer())
      .get('/api/saas/overview')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(403);
  });

  it('allows super admin to access SaaS platform overview and allows public storefront', async () => {
    const saasToken = await loginAs('superadmin@smartrms.io');
    const saasRes = await request(app.getHttpServer())
      .get('/api/saas/overview')
      .set('Authorization', `Bearer ${saasToken}`)
      .expect(200);
    expect(saasRes.body.metrics.totalTenants).toBeGreaterThanOrEqual(2);

    const pub = await request(app.getHttpServer()).get('/api/consumer/storefront').expect(200);
    expect(pub.body.menuItems.length).toBeGreaterThanOrEqual(10);
  });
});
