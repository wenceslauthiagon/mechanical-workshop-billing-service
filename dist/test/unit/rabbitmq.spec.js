"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const rabbitmq_1 = require("../../src/infra/rabbitmq");
describe('RabbitMQ Mock', () => {
    beforeEach(() => {
        (0, rabbitmq_1.resetSubscribers)();
    });
    it('TC0001 - Should connect without throwing', async () => {
        await expect((0, rabbitmq_1.connectRabbitMQ)()).resolves.toBeUndefined();
    });
    it('TC0002 - Should publish event to subscribers', async () => {
        const handler = jest.fn();
        await (0, rabbitmq_1.subscribeEvent)('topic.created', handler);
        const payload = { id: '1' };
        await (0, rabbitmq_1.publishEvent)('topic.created', payload);
        expect(handler).toHaveBeenCalledWith(payload);
    });
    it('TC0003 - Should swallow subscriber errors and continue', async () => {
        const failing = jest.fn().mockRejectedValue(new Error('boom'));
        const ok = jest.fn();
        await (0, rabbitmq_1.subscribeEvent)('topic.error', failing);
        await (0, rabbitmq_1.subscribeEvent)('topic.error', ok);
        await expect((0, rabbitmq_1.publishEvent)('topic.error', { ok: true })).resolves.toBeUndefined();
        expect(failing).toHaveBeenCalled();
        expect(ok).toHaveBeenCalled();
    });
    it('TC0004 - Should reset subscribers', async () => {
        const handler = jest.fn();
        await (0, rabbitmq_1.subscribeEvent)('topic.reset', handler);
        (0, rabbitmq_1.resetSubscribers)();
        await (0, rabbitmq_1.publishEvent)('topic.reset', { id: 2 });
        expect(handler).not.toHaveBeenCalled();
    });
});
