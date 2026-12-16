import request from 'supertest';
import { createApp } from '../app';

describe('API App', () => {
  const app = createApp();

  it('GET /api/health returns 200 ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });

  it('GET /api/places/categories requires authentication', async () => {
    const res = await request(app).get('/api/places/categories');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  it('POST /api/auth/register/request-otp validates payload', async () => {
    const res = await request(app)
      .post('/api/auth/register/request-otp')
      .send({ name: 'A' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });
});
