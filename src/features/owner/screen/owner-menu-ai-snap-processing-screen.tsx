import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "@shared/constants/routes";
import { cn } from "@shared/utils/cn";
import { Pencil, Clock, CheckCircle2, Eye } from "@icons";
import servdLockup from "@ui/assets/menu-add/servd-lockup.svg";
import stepDone from "@ui/assets/menu-processing/step-done.svg";
import stepSpinner from "@ui/assets/menu-processing/step-spinner.svg";
import stepPending from "@ui/assets/menu-processing/step-pending.svg";
import tipAddPhoto from "@ui/assets/menu-processing/tip-add-photo.svg";
import { apiClient } from "@shared/services/api-client";
import { EP } from "@shared/constants/endpoints";
import { useToast } from "@shared/context/toast-context";
import type { AiSnapJobView } from "../types/aisnap";

type StepStatus = "done" | "running" | "pending";

const TIP_ICON = "size-[22px] text-[var(--color-brand-primary)]";

const TIPS: { icon: ReactNode; body: string }[] = [
  {
    icon: (
      <img
        src={tipAddPhoto}
        alt=""
        width={22}
        height={22}
        className="block size-[22px]"
      />
    ),
    body: "You can add more photos on the next screen if we missed a page.",
  },
  {
    icon: <Pencil className={TIP_ICON} />,
    body: "Every dish is editable on the next screen, so you can fix any name or price.",
  },
  {
    icon: <CheckCircle2 className={TIP_ICON} />,
    body: "Nothing goes live until you publish. Guests won’t see the menu while you review.",
  },
  {
    icon: <Clock className={TIP_ICON} />,
    body: "Add prep times to your dishes so guests know how long their order will take.",
  },
  {
    icon: <Eye className={TIP_ICON} />,
    body: "Dishes we’re unsure about are flagged so you can check them first.",
  },
];

const STEP_ICON: Record<StepStatus, string> = {
  done: stepDone,
  running: stepSpinner,
  pending: stepPending,
};

/** Steps advance on a fixed cadence while we poll — real extraction happens server-side (the mock
 * vision provider is synchronous, so the job is usually already `review` by the first poll; a real
 * provider that's slower keeps the job in `extracting` and the steps just hold on the last one
 * until it flips). */
const STEP_MS = 1100;
const TIP_MS = 4000;
const POLL_MS = 1500;

/**
 * @figma-screen Owner · Menu · AI Snap · Processing (extracting)
 * @figma-node   2216:17922
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2216-17922
 * @figma-verified 2026-12-18
 * @route /owner/menu/ai-snap/processing
 * @figma-note "AI Snap · Extracting" (2216:17922); error/stopped states: couldn't-read 2301:18910,
 *   reading-stopped 2301:18954. Polls the real job (NOTE-38); mock provider resolves synchronously.
 */
export function OwnerMenuAiSnapProcessingScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const state = location.state as {
    menuName?: string;
    groupId?: string;
    jobId?: string;
    photoCount?: number;
  } | null;
  const menuName = state?.menuName ?? "Dinner menu";
  const groupId = state?.groupId;
  const jobId = state?.jobId;
  const photoCount = state?.photoCount ?? 3;
  const photos = `${photoCount} photo${photoCount === 1 ? "" : "s"}`;

  const labels = [
    `Reading your ${photos}`,
    "Finding dishes and prices",
    "Sorting dishes into categories",
    "Spotting variations and add-ons",
    "Double-checking prices",
  ];

  const [current, setCurrent] = useState(0);
  const [tip, setTip] = useState(0);
  const [job, setJob] = useState<AiSnapJobView | null>(null);
  const navigatedRef = useRef(false);

  useEffect(() => {
    if (!jobId) {
      navigate(ROUTES.OWNER.MENU_AI_SNAP.absPath, { replace: true });
      return;
    }
    let cancelled = false;
    const poll = async () => {
      try {
        const j = await apiClient.get<AiSnapJobView>(EP.OWNER_AISNAP_JOB(jobId));
        if (!cancelled) setJob(j);
      } catch {
        // transient network hiccup — the interval just tries again
      }
    };
    poll();
    const i = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(i);
    };
  }, [jobId, navigate]);

  useEffect(() => {
    if (!job || navigatedRef.current) return;
    if (job.status === "review" || job.status === "published") {
      navigatedRef.current = true;
      navigate(ROUTES.OWNER.MENU_AI_SNAP_REVIEW.absPath, {
        state: { menuName, groupId, jobId: job.id },
        replace: true,
      });
    } else if (job.status === "failed") {
      navigatedRef.current = true;
      toast(job.failureReason || "Couldn't read that menu — try again with clearer photos.", "error");
      navigate(ROUTES.OWNER.MENU_AI_SNAP.absPath, { state: { menuName, groupId }, replace: true });
    }
  }, [job, menuName, groupId, navigate, toast]);

  // Step animation holds on the last step until the job actually resolves.
  useEffect(() => {
    if (current >= labels.length - 1) return;
    const t = setTimeout(() => setCurrent((c) => c + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [current, labels.length]);

  useEffect(() => {
    const i = setInterval(() => setTip((t) => (t + 1) % TIPS.length), TIP_MS);
    return () => clearInterval(i);
  }, []);

  const statusOf = (i: number): StepStatus =>
    i < current ? "done" : i === current ? "running" : "pending";
  const progress = Math.min(current + 1, labels.length) / labels.length;

  return (
    <div className="flex min-h-screen flex-col items-center bg-[var(--color-panel-bg)] px-[24px] pb-[48px] pt-[40px] md:px-[96px]">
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
        <div className="flex items-center gap-[6px]" aria-label="Step 3 of 4">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={cn(
                "h-[8px] rounded-[99px]",
                i === 2
                  ? "w-[18px] bg-[var(--color-text-muted)]"
                  : "w-[8px] bg-[var(--color-border-subtle)]",
              )}
            />
          ))}
        </div>
      </div>

      <div className="mt-[150px] flex w-full max-w-[528px] flex-col items-center">
        <h1 className="text-center text-[34px] font-medium leading-[42px] tracking-[-0.85px] text-[var(--color-text-primary)]">
          Reading your menu…
        </h1>
        <p className="mt-[10px] text-center text-[14px] leading-[20px] tracking-[-0.056px] text-[var(--color-text-muted)]">
          Pulling dishes from {photos} of your {menuName}
        </p>

        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          className="relative mt-[28px] h-[8px] w-full overflow-hidden rounded-[99px] bg-[#efefed]"
        >
          <div
            className="absolute left-0 top-0 h-[8px] rounded-[99px] bg-[var(--color-brand-primary)] transition-[width] duration-500 ease-out"
            style={{ width: `${progress * 100}%` }}
          />
        </div>

        <ul className="mt-[32px] flex w-full flex-col gap-[18px] rounded-[12px] border border-[var(--color-border-subtle)] px-[24px] py-[22px]">
          {labels.map((label, i) => {
            const status = statusOf(i);
            return (
              <li key={label} className="flex items-center gap-[12px]">
                <img
                  src={STEP_ICON[status]}
                  alt=""
                  width={20}
                  height={20}
                  className={cn(
                    "block size-[20px] shrink-0",
                    status === "running" &&
                      "animate-spin motion-reduce:animate-none",
                  )}
                />
                <span
                  className={cn(
                    "text-[14px] leading-[20px] tracking-[-0.056px]",
                    status === "done" && "text-[var(--color-text-primary)]",
                    status === "running" &&
                      "font-medium text-[var(--color-brand-primary)]",
                    status === "pending" && "text-[var(--color-text-muted)]",
                  )}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="mt-[28px] flex w-full flex-col items-center gap-[16px] rounded-[12px] bg-[#dce6fb] px-[24px] pb-[18px] pt-[22px]">
          <div
            className="flex w-full items-center gap-[16px]"
            aria-live="polite"
          >
            <span className="flex size-[48px] shrink-0 items-center justify-center rounded-[10px] bg-[var(--color-panel-bg)]">
              {TIPS[tip].icon}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-[2px] text-[14px] leading-[20px] tracking-[-0.056px]">
              <p className="font-semibold text-[var(--color-text-primary)]">
                Did you know?
              </p>
              <p className="text-[var(--color-text-muted)]">{TIPS[tip].body}</p>
            </div>
          </div>
          <div className="flex items-center gap-[6px]">
            {TIPS.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Show tip ${i + 1}`}
                onClick={() => setTip(i)}
                className={cn(
                  "h-[6px] rounded-[99px] bg-[var(--color-brand-primary)] transition-all",
                  i === tip ? "w-[18px]" : "w-[6px] opacity-25",
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
