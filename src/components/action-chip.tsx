import { CircleStop, RotateCw, Sparkles, TrendingUp, Wrench } from "lucide-react";
import type { PlanAction } from "@/lib/types";
import { ACTION_LABEL, ACTION_MEANING } from "@/lib/words";
import { Chip, type ChipTone } from "./ui/chip";

const STYLE: Record<PlanAction, { tone: ChipTone; Icon: typeof TrendingUp }> = {
  scale: { tone: "good", Icon: TrendingUp },
  retest: { tone: "caution", Icon: RotateCw },
  rework: { tone: "serious", Icon: Wrench },
  stop: { tone: "neutral", Icon: CircleStop },
  new_bet: { tone: "accent", Icon: Sparkles },
};

export function ActionChip({ action }: { action: PlanAction }) {
  const { tone, Icon } = STYLE[action];
  return (
    <span title={ACTION_MEANING[action]}>
      <Chip tone={tone} icon={<Icon size={13} aria-hidden="true" />}>
        {ACTION_LABEL[action]}
      </Chip>
    </span>
  );
}
