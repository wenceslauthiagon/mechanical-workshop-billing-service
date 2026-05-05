"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const rabbitmq_1 = require("./infra/rabbitmq");
const billing_service_1 = require("./billing.service");
const mercadopago_client_1 = require("./infra/mercadopago.client");
async function createApp() {
    const app = (0, express_1.default)();
    app.use(express_1.default.json());
    // Conectar event bus
    await (0, rabbitmq_1.connectRabbitMQ)();
    const service = new billing_service_1.BillingService((topic, payload) => {
        (0, rabbitmq_1.publishEvent)(topic, payload).catch(() => undefined);
    });
    // Subscrever comandos do OS
    await (0, rabbitmq_1.subscribeEvent)('command.billing.generate', async (payload) => {
        try {
            const budget = service.generateBudget(payload.orderId, payload.estimatedTotal || 1500);
            const gatewayPayment = await (0, mercadopago_client_1.processPayment)(budget.estimatedTotal, `OS ${payload.orderId} - orçamento mecânica`);
            if (gatewayPayment.status !== 'approved') {
                throw new Error(`PAYMENT_NOT_APPROVED_${gatewayPayment.status.toUpperCase()}`);
            }
            const payment = service.approvePayment(budget.id, budget.estimatedTotal);
            (0, rabbitmq_1.publishEvent)('event.billing.payment_confirmed', {
                orderId: payload.orderId,
                budgetId: budget.id,
                paymentId: payment.id,
                mercadopagoId: gatewayPayment.id,
                amount: payment.amount
            }).catch(() => undefined);
        }
        catch (error) {
            (0, rabbitmq_1.publishEvent)('event.billing.payment_failed', {
                orderId: payload.orderId,
                reason: error.message,
            }).catch(() => undefined);
        }
    });
    // Subscrever pedidos de reembolso
    await (0, rabbitmq_1.subscribeEvent)('command.billing.refund', async (payload) => {
        try {
            service.refund(payload.orderId, payload.reason);
            (0, rabbitmq_1.publishEvent)('event.billing.refunded', { orderId: payload.orderId }).catch(() => { });
        }
        catch (error) {
            (0, rabbitmq_1.publishEvent)('event.billing.refund_failed', {
                orderId: payload.orderId,
                reason: error instanceof Error ? error.message : 'REFUND_FAILED',
            }).catch(() => { });
        }
    });
    app.post('/billing/budget', (req, res) => {
        const { orderId, estimatedTotal } = req.body;
        const budget = service.generateBudget(orderId, estimatedTotal);
        res.status(201).json(budget);
    });
    app.post('/billing/payment/approve', async (req, res) => {
        const { budgetId, amount } = req.body;
        try {
            const gatewayPayment = await (0, mercadopago_client_1.processPayment)(amount, `Aprovação de pagamento do orçamento ${budgetId}`);
            if (gatewayPayment.status !== 'approved') {
                return res.status(402).json({
                    message: `Payment not approved: ${gatewayPayment.status}`,
                });
            }
            const payment = service.approvePayment(budgetId, amount);
            res.status(201).json({ ...payment, mercadopagoId: gatewayPayment.id });
        }
        catch (error) {
            res.status(404).json({
                message: error instanceof Error ? error.message : 'Budget not found',
            });
        }
    });
    app.get('/billing/order/:orderId', (req, res) => {
        try {
            const result = service.getOrderBilling(req.params.orderId);
            res.json(result);
        }
        catch (error) {
            res.status(404).json({
                message: error instanceof Error ? error.message : 'BUDGET_NOT_FOUND',
            });
        }
    });
    app.get('/health', (req, res) => {
        res.json({ status: 'ok' });
    });
    return { app, service };
}
