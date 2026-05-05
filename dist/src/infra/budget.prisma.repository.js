"use strict";
/**
 * Prisma repository for Billing Service.
 * Requires: npx prisma generate (inside phase4/billing-service) before first use.
 *
 * Interfaces below mirror the billing-service Prisma schema to avoid depending
 * on the root-project generated client.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BillingPrismaRepository = void 0;
class BillingPrismaRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    async createBudget(budget) {
        const created = await this.db.budget.create({
            data: {
                id: budget.id,
                orderId: budget.orderId,
                estimatedTotal: budget.estimatedTotal,
                status: budget.status,
            },
        });
        return this.budgetToDomain(created);
    }
    async findBudgetByOrderId(orderId) {
        const raw = await this.db.budget.findFirst({ where: { orderId } });
        return raw ? this.budgetToDomain(raw) : undefined;
    }
    async findBudgetById(id) {
        const raw = await this.db.budget.findUnique({ where: { id } });
        return raw ? this.budgetToDomain(raw) : undefined;
    }
    async createPayment(payment) {
        const created = await this.db.payment.create({
            data: {
                id: payment.id,
                budgetId: payment.budgetId,
                amount: payment.amount,
                status: payment.status,
                mercadopagoId: payment.mercadopagoId ?? null,
            },
        });
        return this.paymentToDomain(created);
    }
    async updatePayment(id, status) {
        await this.db.payment.update({ where: { id }, data: { status } });
    }
    async findPaymentByBudgetId(budgetId) {
        const raw = await this.db.payment.findFirst({ where: { budgetId } });
        return raw ? this.paymentToDomain(raw) : undefined;
    }
    budgetToDomain(raw) {
        return {
            id: raw.id,
            orderId: raw.orderId,
            estimatedTotal: raw.estimatedTotal,
            status: raw.status,
        };
    }
    paymentToDomain(raw) {
        return {
            id: raw.id,
            budgetId: raw.budgetId,
            amount: raw.amount,
            status: raw.status,
            mercadopagoId: raw.mercadopagoId ?? undefined,
        };
    }
}
exports.BillingPrismaRepository = BillingPrismaRepository;
