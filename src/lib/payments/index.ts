import "server-only";
import { paymentMode } from "../config";
import { demoPaymentProvider } from "./demo";
import type { PaymentProvider } from "./types";

export async function getPaymentProvider(): Promise<PaymentProvider> {
  if (paymentMode() === "mollie") {
    const { molliePaymentProvider } = await import("./mollie");
    return molliePaymentProvider;
  }
  if (paymentMode() === "stripe") {
    const { stripePaymentProvider } = await import("./stripe");
    return stripePaymentProvider;
  }
  return demoPaymentProvider;
}
