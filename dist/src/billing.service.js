"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BillingService = void 0;
const node_crypto_1 = require("node:crypto");
class BillingService {
    budgets = new Map();
    payments = new Map();
    processedRefunds = new Set();
    eventEmitter;
    constructor(eventEmitter) {
        this.eventEmitter = eventEmitter;
    }
    generateBudget(orderId, estimatedTotal) {
        const budget = {
            id: (0, node_crypto_1.randomUUID)(),
            orderId,
            estimatedTotal,
            status: 'SENT',
        };
        this.budgets.set(budget.id, budget);
        return budget;
    }
    approvePayment(budgetId, amount) {
        const budget = this.budgets.get(budgetId);
        if (!budget)
            throw new Error('BUDGET_NOT_FOUND');
        // Idempotent: return existing payment if already confirmed
        const existingPayment = [...this.payments.values()].find(item => item.budgetId === budgetId && item.status === 'CONFIRMED');
        if (existingPayment) {
            return existingPayment;
        }
        const payment = {
            id: (0, node_crypto_1.randomUUID)(),
            budgetId,
            amount,
            status: 'CONFIRMED',
        };
        this.payments.set(payment.id, payment);
        budget.status = 'APPROVED';
        this.eventEmitter('event.billing.payment_confirmed', { orderId: budget.orderId, paymentId: payment.id });
        return payment;
    }
    refund(referenceId, reason) {
        const payment = this.resolvePayment(referenceId);
        if (!payment)
            throw new Error('PAYMENT_NOT_FOUND');
        // Idempotent: skip if already processed
        if (this.processedRefunds.has(payment.id)) {
            return;
        }
        this.processedRefunds.add(payment.id);
        const budget = this.budgets.get(payment.budgetId);
        payment.status = 'FAILED';
        this.eventEmitter('event.billing.refund_processed', {
            paymentId: payment.id,
            orderId: budget?.orderId,
            reason,
        });
    }
    getOrderBilling(orderId) {
        const budget = [...this.budgets.values()].find(item => item.orderId === orderId);
        if (!budget) {
            throw new Error('BUDGET_NOT_FOUND');
        }
        const payment = [...this.payments.values()].find(item => item.budgetId === budget.id);
        return { budget, payment };
    }
    resolvePayment(referenceId) {
        const payment = this.payments.get(referenceId);
        if (payment) {
            return payment;
        }
        const budget = [...this.budgets.values()].find(item => item.orderId === referenceId);
        if (!budget) {
            return undefined;
        }
        return [...this.payments.values()].find(item => item.budgetId === budget.id);
    }
}
exports.BillingService = BillingService;
