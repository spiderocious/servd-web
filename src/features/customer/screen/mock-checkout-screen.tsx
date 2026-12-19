import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { formatMoney } from "@shared/utils/money";

/**
 * Stands in for a real provider's hosted checkout surface (backend-integration.md §6.2). A real
 * provider is never reached from here — the caller only ever lands here when the payment's
 * hostedUrl was the mock placeholder (https://mock.pay/<ref>), via the shared payment-launcher.
 *
 * On "Pay", posts the mock provider's own webhook (POST /webhooks/mock, public + unsigned) exactly
 * as a real provider would after a successful charge. Completion is never marked client-side here —
 * the real app surface (order tracking) picks up the result from the order/payment state once the
 * webhook has actually been processed, by polling, same as it would for a real provider.
 */
/**
 * @figma-screen Guest · Mock checkout (dev payment harness)
 * @figma-node   —
 * @figma-url    —
 * @figma-status no-design
 * @figma-verified 2026-12-18
 * @route /mock-checkout
 * @figma-note Dev-only stand-in for a real provider's hosted checkout (backend-integration.md §6.2);
 *   reached only when a payment's hostedUrl is the mock placeholder. Not a product screen — no Figma
 *   node exists. Gap: code-without-design (test harness).
 */
export function MockCheckoutScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const ref = params.get("ref") ?? "";
  const amountMinor = params.get("amount") ?? "0";
  const currency = params.get("currency") ?? "NGN";
  const [method, setMethod] = useState<"card" | "transfer">("card");
  const [status, setStatus] = useState<"idle" | "working" | "done">("idle");
  const [outcome, setOutcome] = useState<"success" | "failed" | null>(null);

  async function complete(kind: "charge.success" | "charge.failed") {
    setStatus("working");
    try {
      await apiClient.post(
        EP.WEBHOOK_MOCK,
        { kind, reference: ref, amountMinor: Number(amountMinor), currency },
        { skipAuth: true },
      );
      setOutcome(kind === "charge.success" ? "success" : "failed");
      setStatus("done");
    } catch {
      setOutcome("failed");
      setStatus("done");
    }
  }

  if (!ref) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0b0b0b] p-6 text-center text-white">
        <p>Missing payment reference. Go back and try again.</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#0b0b0b] p-4">
      <div className="w-full max-w-[380px] rounded-[16px] bg-white p-6 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.5)]">
        <p className="text-center text-[12px] font-semibold uppercase tracking-wide text-[#9ca3af]">
          Mock payment provider
        </p>
        <p className="mt-1 text-center text-[13px] text-[#6b7280]">Ref {ref}</p>

        {status === "done" ? (
          <div className="mt-6 flex flex-col items-center gap-3 text-center">
            <p className="text-[18px] font-semibold text-[#0a0a0a]">
              {outcome === "success" ? "Payment confirmed" : "Payment failed"}
            </p>
            <p className="text-[13px] text-[#6b7280]">
              {outcome === "success"
                ? "The order will update once the webhook has been processed."
                : "You can go back and try again."}
            </p>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="mt-2 w-full rounded-[32px] bg-[#1e3a8a] px-5 py-3 text-[14px] font-semibold text-white"
            >
              Back to the app
            </button>
          </div>
        ) : (
          <>
            <p className="mt-6 text-center text-[32px] font-semibold text-[#0a0a0a]">
              {formatMoney({ amount: amountMinor, currency, currencyCode: currency })}
            </p>

            <div className="mt-6 flex gap-2" role="radiogroup" aria-label="Payment method">
              {(["card", "transfer"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={method === m}
                  onClick={() => setMethod(m)}
                  className={`flex-1 rounded-[10px] border px-3 py-2.5 text-[13px] font-medium capitalize transition-colors ${
                    method === m ? "border-[#1e3a8a] bg-[#e9f2fe] text-[#1e3a8a]" : "border-[#e5e7eb] text-[#374151]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={status === "working"}
              onClick={() => complete("charge.success")}
              className="mt-6 w-full rounded-[32px] bg-[#1e3a8a] px-5 py-3 text-[14px] font-semibold text-white disabled:opacity-60"
            >
              {status === "working" ? "Processing…" : `Pay ${formatMoney({ amount: amountMinor, currency, currencyCode: currency })}`}
            </button>
            <button
              type="button"
              disabled={status === "working"}
              onClick={() => complete("charge.failed")}
              className="mt-2 w-full rounded-[32px] border border-[#e5e7eb] px-5 py-3 text-[13px] font-medium text-[#6b7280] disabled:opacity-60"
            >
              Simulate failure
            </button>
          </>
        )}
      </div>
    </div>
  );
}
