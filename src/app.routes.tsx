import { lazy } from "react";
import { Navigate, type RouteObject } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { RequireAuth } from "@shared/components/require-auth";
import { AppEntrypoint } from "./app.entrypoint";
import { RouteErrorBoundary } from "@shared/components/error-boundary";

const DesignSystemScreen = lazy(() =>
  import("./features/design-system/screen/design-system-screen").then((m) => ({
    default: m.DesignSystemScreen,
  })),
);

const IndexScreen = lazy(() =>
  import("./features/auth/screen/index-screen").then((m) => ({
    default: m.IndexScreen,
  })),
);

const SignUpScreen = lazy(() =>
  import("./features/auth/screen/sign-up-screen").then((m) => ({
    default: m.SignUpScreen,
  })),
);

const LoginScreen = lazy(() =>
  import("./features/auth/screen/login-screen").then((m) => ({
    default: m.LoginScreen,
  })),
);

const EnterCodeScreen = lazy(() =>
  import("./features/auth/screen/enter-code-screen").then((m) => ({
    default: m.EnterCodeScreen,
  })),
);

const PlanSelectScreen = lazy(() =>
  import("./features/auth/screen/plan-select-screen").then((m) => ({
    default: m.PlanSelectScreen,
  })),
);

const CheckoutScreen = lazy(() =>
  import("./features/auth/screen/checkout-screen").then((m) => ({
    default: m.CheckoutScreen,
  })),
);

const RoleSelectScreen = lazy(() =>
  import("./features/auth/screen/role-select-screen").then((m) => ({
    default: m.RoleSelectScreen,
  })),
);

const MenuScreen = lazy(() =>
  import("./features/customer/screen/menu-screen").then((m) => ({
    default: m.MenuScreen,
  })),
);

const QrLandingScreen = lazy(() =>
  import("./features/customer/screen/qr-landing-screen").then((m) => ({
    default: m.QrLandingScreen,
  })),
);

const MockCheckoutScreen = lazy(() =>
  import("./features/customer/screen/mock-checkout-screen").then((m) => ({
    default: m.MockCheckoutScreen,
  })),
);

const KitchenOrdersScreen = lazy(() =>
  import("./features/kitchen/screen/kitchen-orders-screen").then((m) => ({
    default: m.KitchenOrdersScreen,
  })),
);

const KitchenDisplayScreen = lazy(() =>
  import("./features/kitchen/screen/kitchen-display-screen").then((m) => ({
    default: m.KitchenDisplayScreen,
  })),
);

const KitchenMenuScreen = lazy(() =>
  import("./features/kitchen/screen/kitchen-menu-screen").then((m) => ({
    default: m.KitchenMenuScreen,
  })),
);

const KitchenDashboardScreen = lazy(() =>
  import("./features/kitchen/screen/kitchen-dashboard-screen").then((m) => ({
    default: m.KitchenDashboardScreen,
  })),
);

const WaiterCallsScreen = lazy(() =>
  import("./features/waiter/screen/waiter-calls-screen").then((m) => ({
    default: m.WaiterCallsScreen,
  })),
);

const WaiterOrdersScreen = lazy(() =>
  import("./features/waiter/screen/waiter-orders-screen").then((m) => ({
    default: m.WaiterOrdersScreen,
  })),
);

const WaiterTablesScreen = lazy(() =>
  import("./features/waiter/screen/waiter-tables-screen").then((m) => ({
    default: m.WaiterTablesScreen,
  })),
);

const WaiterMeScreen = lazy(() =>
  import("./features/waiter/screen/waiter-me-screen").then((m) => ({
    default: m.WaiterMeScreen,
  })),
);

const WaiterLoginScreen = lazy(() =>
  import("./features/waiter/screen/waiter-login-screen").then((m) => ({
    default: m.WaiterLoginScreen,
  })),
);

const OwnerDashboardScreen = lazy(() =>
  import("./features/owner/screen/owner-dashboard-screen").then((m) => ({
    default: m.OwnerDashboardScreen,
  })),
);

const OwnerOrdersScreen = lazy(() =>
  import("./features/owner/screen/owner-orders-screen").then((m) => ({
    default: m.OwnerOrdersScreen,
  })),
);

const OwnerMenuScreen = lazy(() =>
  import("./features/owner/screen/owner-menu-screen").then((m) => ({
    default: m.OwnerMenuScreen,
  })),
);

const OwnerMenuAddScreen = lazy(() =>
  import("./features/owner/screen/owner-menu-add-screen").then((m) => ({
    default: m.OwnerMenuAddScreen,
  })),
);

const OwnerMenuAddManualScreen = lazy(() =>
  import("./features/owner/screen/owner-menu-add-manual-screen").then((m) => ({
    default: m.OwnerMenuAddManualScreen,
  })),
);

const OwnerMenuAiSnapScreen = lazy(() =>
  import("./features/owner/screen/owner-menu-ai-snap-screen").then((m) => ({
    default: m.OwnerMenuAiSnapScreen,
  })),
);

const OwnerMenuAiSnapProcessingScreen = lazy(() =>
  import("./features/owner/screen/owner-menu-ai-snap-processing-screen").then(
    (m) => ({
      default: m.OwnerMenuAiSnapProcessingScreen,
    }),
  ),
);

const OwnerMenuAiSnapReviewScreen = lazy(() =>
  import("./features/owner/screen/owner-menu-ai-snap-review-screen").then(
    (m) => ({
      default: m.OwnerMenuAiSnapReviewScreen,
    }),
  ),
);

const OwnerMenuGroupScreen = lazy(() =>
  import("./features/owner/screen/owner-menu-group-screen").then((m) => ({
    default: m.OwnerMenuGroupScreen,
  })),
);

const OwnerTablesScreen = lazy(() =>
  import("./features/owner/screen/owner-tables-screen").then((m) => ({
    default: m.OwnerTablesScreen,
  })),
);

const OwnerFinanceScreen = lazy(() =>
  import("./features/owner/screen/owner-finance-screen").then((m) => ({
    default: m.OwnerFinanceScreen,
  })),
);

const OwnerPayoutRequestsScreen = lazy(() =>
  import("./features/owner/screen/owner-payout-requests-screen").then((m) => ({
    default: m.OwnerPayoutRequestsScreen,
  })),
);

const OwnerPayoutAccountsScreen = lazy(() =>
  import("./features/owner/screen/owner-payout-accounts-screen").then((m) => ({
    default: m.OwnerPayoutAccountsScreen,
  })),
);

const OwnerReportsScreen = lazy(() =>
  import("./features/owner/screen/owner-reports-screen").then((m) => ({
    default: m.OwnerReportsScreen,
  })),
);

const OwnerReportsSalesScreen = lazy(() =>
  import("./features/owner/screen/owner-reports-sales-screen").then((m) => ({
    default: m.OwnerReportsSalesScreen,
  })),
);

const OwnerReportsOrdersScreen = lazy(() =>
  import("./features/owner/screen/owner-reports-orders-screen").then((m) => ({
    default: m.OwnerReportsOrdersScreen,
  })),
);

const OwnerReportsPaymentsScreen = lazy(() =>
  import("./features/owner/screen/owner-reports-payments-screen").then((m) => ({
    default: m.OwnerReportsPaymentsScreen,
  })),
);

const OwnerReportsWaiterCallsScreen = lazy(() =>
  import("./features/owner/screen/owner-reports-waiter-calls-screen").then(
    (m) => ({ default: m.OwnerReportsWaiterCallsScreen }),
  ),
);

const OwnerSettingsScreen = lazy(() =>
  import("./features/owner/screen/owner-settings-screen").then((m) => ({
    default: m.OwnerSettingsScreen,
  })),
);

const OwnerSettingsPlanScreen = lazy(() =>
  import("./features/owner/screen/owner-settings-plan-screen").then((m) => ({
    default: m.OwnerSettingsPlanScreen,
  })),
);

const OwnerSettingsInviteScreen = lazy(() =>
  import("./features/owner/screen/owner-settings-invite-screen").then((m) => ({
    default: m.OwnerSettingsInviteScreen,
  })),
);

const OwnerSettingsRoleScreen = lazy(() =>
  import("./features/owner/screen/owner-settings-role-screen").then((m) => ({
    default: m.OwnerSettingsRoleScreen,
  })),
);

const OwnerSettingsRoleEditorScreen = lazy(() =>
  import("./features/owner/screen/owner-settings-role-editor-screen").then(
    (m) => ({
      default: m.OwnerSettingsRoleEditorScreen,
    }),
  ),
);

export const routes: RouteObject[] = [
  {
    path: ROUTES.ROOT.absPath,
    Component: AppEntrypoint,
    ErrorBoundary: RouteErrorBoundary,
    children: [
      {
        index: true,
        Component: IndexScreen,
      },
      {
        path: ROUTES.DESIGN_SYSTEM.relativePath,
        Component: DesignSystemScreen,
      },
      {
        path: ROUTES.ONBOARDING.ROOT.relativePath,
        children: [
          {
            path: ROUTES.ONBOARDING.SIGN_UP.relativePath,
            Component: SignUpScreen,
          },
          {
            path: ROUTES.ONBOARDING.LOGIN.relativePath,
            Component: LoginScreen,
          },
          {
            path: ROUTES.ONBOARDING.ENTER_CODE.relativePath,
            Component: EnterCodeScreen,
          },
          {
            path: ROUTES.ONBOARDING.PLAN_SELECTION.relativePath,
            Component: PlanSelectScreen,
          },
          {
            path: ROUTES.ONBOARDING.CHECKOUT.relativePath,
            Component: CheckoutScreen,
          },
          {
            path: ROUTES.ONBOARDING.ROLE_SELECTION.relativePath,
            Component: RoleSelectScreen,
          },
        ],
      },
      {
        path: ROUTES.CUSTOMER.MENU.relativePath,
        Component: MenuScreen,
      },
      {
        path: ROUTES.QR_LANDING.relativePath,
        Component: QrLandingScreen,
      },
      {
        path: ROUTES.MOCK_CHECKOUT.relativePath,
        Component: MockCheckoutScreen,
      },
      {
        path: ROUTES.KITCHEN.ROOT.relativePath,
        Component: () => <RequireAuth audience="staff" />,
        children: [
          {
            path: ROUTES.KITCHEN.ORDERS.relativePath,
            Component: KitchenOrdersScreen,
          },
          {
            path: ROUTES.KITCHEN.DISPLAY.relativePath,
            Component: KitchenDisplayScreen,
          },
          {
            path: ROUTES.KITCHEN.MENU.relativePath,
            Component: KitchenMenuScreen,
          },
          {
            path: ROUTES.KITCHEN.DASHBOARD.relativePath,
            Component: KitchenDashboardScreen,
          },
        ],
      },
      {
        path: ROUTES.WAITER.ROOT.relativePath,
        children: [
          {
            index: true,
            element: <Navigate to={ROUTES.WAITER.CALLS.absPath} replace />,
          },
          {
            path: ROUTES.WAITER.CALLS.relativePath,
            Component: WaiterCallsScreen,
          },
          {
            path: ROUTES.WAITER.ORDERS.relativePath,
            Component: WaiterOrdersScreen,
          },
          {
            path: ROUTES.WAITER.TABLES.relativePath,
            Component: WaiterTablesScreen,
          },
          {
            path: ROUTES.WAITER.TABLE_DETAIL.relativePath,
            Component: WaiterTablesScreen,
          },
          { path: ROUTES.WAITER.ME.relativePath, Component: WaiterMeScreen },
          {
            path: ROUTES.WAITER.LOGIN.relativePath,
            Component: WaiterLoginScreen,
          },
        ],
      },
      {
        path: ROUTES.OWNER.ROOT.relativePath,
        Component: () => <RequireAuth audience="owner" />,
        children: [
          {
            path: ROUTES.OWNER.DASHBOARD.relativePath,
            Component: OwnerDashboardScreen,
          },
          {
            path: ROUTES.OWNER.ORDERS.relativePath,
            Component: OwnerOrdersScreen,
          },
          { path: ROUTES.OWNER.MENU.relativePath, Component: OwnerMenuScreen },
          {
            path: ROUTES.OWNER.MENU_ADD.relativePath,
            Component: OwnerMenuAddScreen,
          },
          {
            path: ROUTES.OWNER.MENU_ADD_MANUAL.relativePath,
            Component: OwnerMenuAddManualScreen,
          },
          {
            path: ROUTES.OWNER.MENU_AI_SNAP.relativePath,
            Component: OwnerMenuAiSnapScreen,
          },
          {
            path: ROUTES.OWNER.MENU_AI_SNAP_PHOTOS.relativePath,
            Component: OwnerMenuAiSnapScreen,
          },
          {
            path: ROUTES.OWNER.MENU_AI_SNAP_PROCESSING.relativePath,
            Component: OwnerMenuAiSnapProcessingScreen,
          },
          {
            path: ROUTES.OWNER.MENU_AI_SNAP_REVIEW.relativePath,
            Component: OwnerMenuAiSnapReviewScreen,
          },
          {
            path: ROUTES.OWNER.MENU_GROUP_CATEGORIES.relativePath,
            Component: OwnerMenuGroupScreen,
          },
          {
            path: ROUTES.OWNER.MENU_GROUP_ADDONS.relativePath,
            Component: OwnerMenuGroupScreen,
          },
          {
            path: ROUTES.OWNER.MENU_GROUP.relativePath,
            Component: OwnerMenuGroupScreen,
          },
          {
            path: ROUTES.OWNER.TABLES.relativePath,
            Component: OwnerTablesScreen,
          },
          {
            path: ROUTES.OWNER.PAYOUTS.relativePath,
            Component: OwnerFinanceScreen,
          },
          {
            path: ROUTES.OWNER.PAYOUT_REQUESTS.relativePath,
            Component: OwnerPayoutRequestsScreen,
          },
          {
            path: ROUTES.OWNER.PAYOUT_DETAIL.relativePath,
            Component: OwnerPayoutRequestsScreen,
          },
          {
            path: ROUTES.OWNER.PAYOUT_ACCOUNTS.relativePath,
            Component: OwnerPayoutAccountsScreen,
          },
          {
            path: ROUTES.OWNER.REPORTS.relativePath,
            Component: OwnerReportsScreen,
          },
          {
            path: ROUTES.OWNER.REPORTS_SALES.relativePath,
            Component: OwnerReportsSalesScreen,
          },
          {
            path: ROUTES.OWNER.REPORTS_ORDERS.relativePath,
            Component: OwnerReportsOrdersScreen,
          },
          {
            path: ROUTES.OWNER.REPORTS_PAYMENTS.relativePath,
            Component: OwnerReportsPaymentsScreen,
          },
          {
            path: ROUTES.OWNER.REPORTS_WAITER_CALLS.relativePath,
            Component: OwnerReportsWaiterCallsScreen,
          },
          {
            path: ROUTES.OWNER.SETTINGS.relativePath,
            Component: OwnerSettingsScreen,
          },
          {
            path: ROUTES.OWNER.SETTINGS_BILLING.relativePath,
            Component: OwnerSettingsScreen,
          },
          {
            path: ROUTES.OWNER.SETTINGS_STAFF.relativePath,
            Component: OwnerSettingsScreen,
          },
          {
            path: ROUTES.OWNER.SETTINGS_SECURITY.relativePath,
            Component: OwnerSettingsScreen,
          },
          {
            path: ROUTES.OWNER.SETTINGS_AUDIT.relativePath,
            Component: OwnerSettingsScreen,
          },
          {
            path: ROUTES.OWNER.SETTINGS_PREFERENCES.relativePath,
            Component: OwnerSettingsScreen,
          },
          {
            path: ROUTES.OWNER.SETTINGS_TAXES.relativePath,
            Component: OwnerSettingsScreen,
          },
          {
            path: ROUTES.OWNER.SETTINGS_ROLES.relativePath,
            Component: OwnerSettingsScreen,
          },
          {
            path: ROUTES.OWNER.SETTINGS_ROLE_NEW.relativePath,
            Component: OwnerSettingsRoleEditorScreen,
          },
          {
            path: ROUTES.OWNER.SETTINGS_ROLE.relativePath,
            Component: OwnerSettingsRoleScreen,
          },
          {
            path: ROUTES.OWNER.SETTINGS_ROLE_EDIT.relativePath,
            Component: OwnerSettingsRoleEditorScreen,
          },
          {
            path: ROUTES.OWNER.SETTINGS_STAFF_INVITE.relativePath,
            Component: OwnerSettingsInviteScreen,
          },
          {
            path: ROUTES.OWNER.SETTINGS_BILLING_PLAN.relativePath,
            Component: OwnerSettingsPlanScreen,
          },
        ],
      },
    ],
  },
];
