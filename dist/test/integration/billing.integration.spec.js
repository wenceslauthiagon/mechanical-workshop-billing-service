"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const node_crypto_1 = require("node:crypto");
const app_1 = require("../../src/app");
describe('Billing Service - Integration Tests', () => {
    const randomAmount = (min, max) => Number((Math.random() * (max - min) + min).toFixed(2));
    let app;
    beforeAll(async () => {
        const ctx = await (0, app_1.createApp)();
        app = ctx.app;
    });
    describe('POST /billing/budget', () => {
        it('TC0001 - Should create a budget successfully', async () => {
            const payload = {
                orderId: (0, node_crypto_1.randomUUID)(),
                estimatedTotal: randomAmount(200, 3000),
            };
            const response = await (0, supertest_1.default)(app)
                .post('/billing/budget')
                .send(payload)
                .expect(201);
            expect(response.body).toMatchObject({
                id: expect.any(String),
                orderId: payload.orderId,
                estimatedTotal: payload.estimatedTotal,
                status: 'SENT',
            });
        });
    });
    describe('POST /billing/payment/approve', () => {
        it('TC0001 - Should approve payment for existing budget', async () => {
            const orderId = (0, node_crypto_1.randomUUID)();
            const amount = randomAmount(100, 2000);
            const budgetRes = await (0, supertest_1.default)(app)
                .post('/billing/budget')
                .send({ orderId, estimatedTotal: amount })
                .expect(201);
            const paymentRes = await (0, supertest_1.default)(app)
                .post('/billing/payment/approve')
                .send({ budgetId: budgetRes.body.id, amount })
                .expect(201);
            expect(paymentRes.body).toMatchObject({
                id: expect.any(String),
                budgetId: budgetRes.body.id,
                amount,
                status: 'CONFIRMED',
            });
        });
        it('TC0002 - Should return 404 when budget not found', async () => {
            const response = await (0, supertest_1.default)(app)
                .post('/billing/payment/approve')
                .send({ budgetId: (0, node_crypto_1.randomUUID)(), amount: 500 })
                .expect(404);
            expect(response.body).toHaveProperty('message', 'BUDGET_NOT_FOUND');
        });
    });
    describe('GET /health', () => {
        it('TC0001 - Should return health status ok', async () => {
            const response = await (0, supertest_1.default)(app).get('/health').expect(200);
            expect(response.body).toEqual({ status: 'ok' });
        });
    });
});
