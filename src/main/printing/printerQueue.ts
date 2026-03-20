import { printReceiptAndKitchen } from './printOrder';

let printQueue: Promise<void> = Promise.resolve();

export function enqueueReceiptAndKitchen(orderId: number) {
  printQueue = printQueue.then(async () => {
    await printReceiptAndKitchen(orderId);
  });

  // Never break the chain; if printing fails, keep the queue flowing.
  printQueue = printQueue.catch((err) => {
    console.error('[printer] Print job failed:', err);
  });

  return printQueue;
}

