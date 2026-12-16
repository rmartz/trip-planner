import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { TripPhase } from "@/lib/types/trip";
import { PHASE_PILL_COPY } from "./PhasePill.copy";

export interface PhasePillProps {
  phase: TripPhase;
}

export function PhasePill({ phase }: PhasePillProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "tracking-[0.06em] uppercase",
        phase === TripPhase.Settled && "text-muted-foreground",
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-destructive" />
      {PHASE_PILL_COPY[phase]}
    </Badge>
  );
}
