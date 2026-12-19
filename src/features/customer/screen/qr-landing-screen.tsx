import { useEffect } from "react";
import { Navigate, useParams } from "react-router-dom";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { ROUTES } from "@shared/constants/routes";

/**
 * Resolves the owner's table QR link (<GUEST_BASE_URL>/t/<token>, see table.service.go) into the
 * real customer menu route carrying the same token, and fires the scan beacon the backend expects
 * at this path (POST /t/:token/scan) so the owner's "scans today" count is accurate. The scan POST
 * is best-effort: a guest should never be blocked from ordering by a beacon failing.
 */
/**
 * @figma-screen Guest · QR landing (token resolver)
 * @figma-node   —
 * @figma-url    —
 * @figma-status no-design
 * @figma-verified 2026-12-18
 * @route /t/:token
 * @figma-note Infrastructure redirect: resolves the owner's table QR link into the real customer
 *   menu route and fires the scan beacon. Renders no UI, so no Figma node exists. Gap: code-without-design.
 */
export function QrLandingScreen() {
  const { token } = useParams<{ token: string }>();

  useEffect(() => {
    if (!token) return;
    apiClient.post(EP.TABLE_SCAN(token), {}, { skipAuth: true }).catch(() => {
      // best-effort; a guest should never be blocked from ordering by this failing
    });
  }, [token]);

  if (!token) return <Navigate to={ROUTES.ROOT.absPath} replace />;
  return <Navigate to={ROUTES.CUSTOMER.MENU.absPath.replace(":tableToken", token)} replace />;
}
