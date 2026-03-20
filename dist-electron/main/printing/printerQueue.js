"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.enqueueReceiptAndKitchen = enqueueReceiptAndKitchen;
const printOrder_1 = require("./printOrder");
let printQueue = Promise.resolve();
function enqueueReceiptAndKitchen(orderId) {
    printQueue = printQueue.then(async () => {
        await (0, printOrder_1.printReceiptAndKitchen)(orderId);
    });
    // Never break the chain; if printing fails, keep the queue flowing.
    printQueue = printQueue.catch((err) => {
        console.error('[printer] Print job failed:', err);
    });
    return printQueue;
}
