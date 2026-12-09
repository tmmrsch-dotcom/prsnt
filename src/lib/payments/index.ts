import "server-only";
import { paymentMode } from "../config";
import { demoPaymentProvider } from "./demo";
import type { PaymentProvider } from "./types";

export async function getPaymentProvider(): Promise<PaymentProvider> {
  if (paymentMode() === "stripe") {
    const { stripePaymentProvider } = await import("./stripe");
    return stripePaymentProvider;
  }
  return demoPaymentProvider;
}
