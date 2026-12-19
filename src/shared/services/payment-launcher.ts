import { ROUTES } from "@shared/constants/routes";

/**
 * The provider-agnostic payment launcher (backend-integration.md §6.1). This is the only place
 * that knows about provider surfaces — `isMockUrl` detects the mock provider's placeholder
 * hostedUrl (https://mock.pay/<ref>, which renders nothing real) and routes to this app's own
 * in-app /mock-checkout page instead; a real provider's hostedUrl is launched as a normal
 * navigation. Swapping in a real provider's inline JS later is a one-file change here.
 *
 * Used from both the staff side (POST /staff/payments/charge, collect-payments permission) and the
 * guest side (POST /orders/:tableToken/pay, FLAG-23) — both return the same pending PaymentView
 * shape, so this one launcher covers either caller.
 */

export function isMockUrl(url: string | null | undefined): boolean {
  return !!url && url.startsWith("https://mock.pay/");
}

export function mockCheckoutUrl(ref: string, amountMinor: number | string, currencyCode: string): string {
  const params = new URLSearchParams({ ref, amount: String(amountMinor), currency: currencyCode });
  return `${ROUTES.MOCK_CHECKOUT.absPath}?${params.toString()}`;
}

/** Launches a payment's hosted surface. Call this right after POST /staff/payments/charge, or
 * POST /orders/:tableToken/pay from the guest app, returns a pending PaymentView. */
export function launchPayment(opts: { ref: string; hostedUrl: string | null; amountMinor: number | string; currencyCode: string }) {
  if (isMockUrl(opts.hostedUrl)) {
    window.location.assign(mockCheckoutUrl(opts.ref, opts.amountMinor, opts.currencyCode));
    return;
  }
  if (opts.hostedUrl) {
    window.location.assign(opts.hostedUrl);
  }
  // no hostedUrl: pending with nothing to launch — the caller should poll the payment/order status.
}
