"use strict";
// Mock local RabbitMQ implementation
// This allows local development without RabbitMQ broker
// In production, replace with real amqplib: https://github.com/amqplib/amqplib
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectRabbitMQ = connectRabbitMQ;
exports.publishEvent = publishEvent;
exports.subscribeEvent = subscribeEvent;
exports.resetSubscribers = resetSubscribers;
const subscribers = new Map();
async function connectRabbitMQ() {
    // no-op for local mock
}
async function publishEvent(topic, payload) {
    // Simular delay
    await new Promise(resolve => setTimeout(resolve, 10));
    // Emitir para subscribers
    const handlers = subscribers.get(topic);
    if (handlers) {
        for (const handler of handlers) {
            await Promise.resolve(handler(payload)).catch(() => undefined);
        }
    }
}
async function subscribeEvent(topic, handler) {
    if (!subscribers.has(topic)) {
        subscribers.set(topic, new Set());
    }
    const topicSubscribers = subscribers.get(topic);
    if (topicSubscribers) {
        topicSubscribers.add(handler);
    }
}
// For testing: reset state
function resetSubscribers() {
    subscribers.clear();
}
