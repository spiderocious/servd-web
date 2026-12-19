import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import servdLockup from "@ui/assets/menu-add/servd-lockup.svg";
import closeIcon from "@ui/assets/menu-add/close.svg";
import pencilIcon from "@ui/assets/menu-add/icon-pencil.svg";
import cameraIcon from "@ui/assets/menu-add/icon-camera.svg";
import arrowRightIcon from "@ui/assets/menu-add/arrow-right.svg";
import sparkleIcon from "@ui/assets/menu-add/sparkle.svg";

/** Skeleton sections shown in the preview card (Figma 4087:40636). */
const PREVIEW_SECTIONS = [
  { title: "Peppersoup", bars: [120, 157, 124] },
  { title: "Rice", bars: [120, 157] },
  { title: "Drinks", bars: [120, 157] },
];

const PREVIEW_GRADIENT =
  "linear-gradient(135deg, rgb(245, 247, 255) 7.14%, rgb(204, 219, 252) 42.86%, rgb(107, 143, 242) 78.57%)";

interface MethodOptionProps {
  icon: string;
  title: string;
  description: string;
  badge?: string;
  highlighted?: boolean;
  onClick: () => void;
}

function MethodOption({
  icon,
  title,
  description,
  badge,
  highlighted = false,
  onClick,
}: Readonly<MethodOptionProps>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex w-full items-center gap-[18px] rounded-[14px] p-[18px] text-left transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)] focus-visible:ring-offset-2",
        highlighted
          ? "border-2 border-[var(--color-brand-primary)] bg-[rgba(220,230,251,0.5)]"
          : "border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] hover:border-[var(--color-brand-primary)]",
      )}
    >
      <span className="flex size-[64px] shrink-0 items-center justify-center rounded-[12px] bg-[#dce6fb]">
        <img
          src={icon}
          alt=""
          width={28}
          height={28}
          className="block size-[28px]"
        />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <span className="flex items-center gap-[8px]">
          <span className="text-[16px] font-medium leading-[24px] tracking-[-0.096px] text-[var(--color-text-primary)]">
            {title}
          </span>
          {badge && (
            <span className="flex items-center gap-[4px] rounded-[99px] bg-[#dce6fb] px-[8px] py-[2px]">
              <img
                src={sparkleIcon}
                alt=""
                width={12}
                height={12}
                className="block size-[12px]"
              />
              <span className="text-[11px] font-semibold leading-[14px] tracking-[-0.044px] text-[var(--color-brand-primary)]">
                {badge}
              </span>
            </span>
          )}
        </span>
        <span className="text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-muted)]">
          {description}
        </span>
      </span>
      <img
        src={arrowRightIcon}
        alt=""
        width={20}
        height={20}
        className="block size-[20px] shrink-0 transition-transform group-hover:translate-x-[2px]"
      />
    </button>
  );
}

/**
 * @figma-screen Owner · Menu · Add menu (choose method)
 * @figma-node   2187:14623
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2187-14623
 * @figma-verified 2026-12-18
 * @route /owner/menu/add
 * @figma-note "Add menu · Name and method" (2187:14623) — pick how to add dishes (manual / AI Snap).
 *   Older "Add menu · Choose method" frame 187:8163 is superseded. Also serves /owner/menu/ai-snap.
 */
export function OwnerMenuAddScreen() {
  const navigate = useNavigate();
  const [menuName, setMenuName] = useState("Lunch menu");
  const name = menuName.trim();

  function go(path: string) {
    navigate(path, { state: { menuName: name || "Lunch menu" } });
  }

  return (
    <div className="flex h-screen min-h-[720px] bg-[var(--color-panel-bg)] py-[24px] xl:pr-[24px]">
      {/* Left: form */}
      <div className="min-w-0 flex-1 overflow-y-auto px-[24px] pt-[16px] md:px-[80px] md:pt-[40px]">
        <div className="mx-auto flex w-full max-w-[576px] flex-col">
          <div className="flex w-full items-center">
            <div className="flex flex-1 items-center">
              <img
                src={servdLockup}
                alt="Servd"
                width={104}
                height={24}
                className="block h-[24px] w-[104px]"
              />
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => navigate(ROUTES.OWNER.MENU.absPath)}
              className="size-[36px] shrink-0 rounded-[2px] transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)]"
            >
              <img
                src={closeIcon}
                alt=""
                width={36}
                height={36}
                className="block size-[36px]"
              />
            </button>
          </div>

          <h1 className="mt-[64px] md:mt-[120px] text-[34px] font-medium leading-[42px] tracking-[-0.85px] text-[var(--color-text-primary)]">
            Create a menu
          </h1>
          <p className="mt-[12px] text-[15px] leading-[20px] tracking-[-0.06px] text-[var(--color-text-muted)]">
            Give it a name, then choose how to add dishes. Everything you add
            goes into this menu.
          </p>

          <div className="mt-[40px] flex w-full flex-col gap-[6px]">
            <label
              htmlFor="menu-name"
              className="text-[14px] font-medium leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)]"
            >
              Menu name
            </label>
            <input
              id="menu-name"
              type="text"
              value={menuName}
              onChange={(e) => setMenuName(e.target.value)}
              placeholder="Lunch menu"
              className="h-[40px] w-full rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-panel-bg)] px-[12px] text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-primary)] outline-none transition-colors placeholder:text-[var(--color-text-disabled)] focus:border-[var(--color-brand-primary)]"
            />
            <p className="text-[13px] leading-[18px] text-[var(--color-text-muted)]">
              Guests see this as a tab on your menu, for example Lunch, Dinner
              or Drinks.
            </p>
          </div>

          <h2 className="mt-[28px] text-[16px] font-semibold leading-[22px] text-[var(--color-text-primary)]">
            How do you want to add dishes?
          </h2>

          <div className="mt-[12px] flex w-full flex-col gap-[14px] pb-[40px]">
            <MethodOption
              icon={pencilIcon}
              title="Enter manually"
              description="Type in each dish yourself, with photos, prices, variations and add-ons."
              onClick={() => go(ROUTES.OWNER.MENU_ADD_MANUAL.absPath)}
            />
            <MethodOption
              icon={cameraIcon}
              title="AI Snap menu"
              badge="Free this month"
              description="Snap or upload photos of your paper menu. We’ll pull out every dish, price, category and add-on for you to check."
              highlighted
              onClick={() => go(ROUTES.OWNER.MENU_AI_SNAP_PHOTOS.absPath)}
            />
          </div>
        </div>
      </div>

      {/* Right: preview */}
      <div
        aria-hidden="true"
        className="relative hidden h-full w-[640px] shrink-0 overflow-hidden xl:block rounded-[20px] border border-[#ccdbfc]"
        style={{ backgroundImage: PREVIEW_GRADIENT }}
      >
        <div className="absolute left-1/2 top-1/2 flex h-[560px] w-[440px] -translate-x-1/2 -translate-y-1/2 flex-col gap-[16px] overflow-hidden rounded-[14px] bg-[rgba(255,255,255,0.85)] px-[22px] pt-[22px]">
          <p className="truncate text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-muted)]">
            {name || "Lunch menu"}
          </p>
          {PREVIEW_SECTIONS.map((section) => (
            <div
              key={section.title}
              className="flex w-full flex-col gap-[12px]"
            >
              <p className="text-[13px] leading-[18px] tracking-[-0.026px] text-[var(--color-text-muted)]">
                {section.title}
              </p>
              {section.bars.map((width, i) => (
                <div key={i} className="flex w-full items-center gap-[12px]">
                  <div className="size-[32px] shrink-0 rounded-[7px] bg-[#ececea]" />
                  <div
                    className="h-[10px] shrink-0 rounded-[99px] bg-[rgba(31,28,26,0.08)]"
                    style={{ width }}
                  />
                  <div className="flex-1" />
                  <div className="h-[10px] w-[56px] shrink-0 rounded-[99px] bg-[rgba(31,28,26,0.06)]" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
