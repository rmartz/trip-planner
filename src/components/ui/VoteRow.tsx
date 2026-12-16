"use client";

import { cn } from "@/lib/utils";
import { InterestVote } from "@/lib/types/interest-vote";
import { VOTE_ROW_COPY } from "./VoteRow.copy";

export interface VoteCounts {
  yes: number;
  maybe: number;
  no: number;
}

interface VoteRowReadOnlyProps {
  value: InterestVote | undefined;
  counts: VoteCounts;
  hideButtons: true;
  onChange?: undefined;
}

interface VoteRowInteractiveProps {
  value: InterestVote | undefined;
  counts: VoteCounts;
  hideButtons?: false;
  onChange: (vote: InterestVote) => void;
}

export type VoteRowProps = VoteRowReadOnlyProps | VoteRowInteractiveProps;

interface VoteButtonProps {
  label: string;
  vote: InterestVote;
  selected: boolean;
  onSelect: (vote: InterestVote) => void;
}

function VoteButton({ label, vote, selected, onSelect }: VoteButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => {
        onSelect(vote);
      }}
      className={cn(
        "rounded-md border px-1 py-1.5 type-pill transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        selected
          ? "border-primary bg-primary font-semibold text-primary-foreground"
          : "border-border bg-background text-secondary-foreground hover:bg-muted",
      )}
    >
      {label}
    </button>
  );
}

export function VoteRow(props: VoteRowProps) {
  const { counts, value } = props;
  return (
    <div className="flex flex-col gap-1">
      <p className="type-meta">
        {VOTE_ROW_COPY.aggregateCounts(counts.yes, counts.maybe, counts.no)}
      </p>
      {!props.hideButtons && (
        <div className="grid grid-cols-3 gap-1.5">
          <VoteButton
            label={VOTE_ROW_COPY.yesLabel}
            vote={InterestVote.Yes}
            selected={value === InterestVote.Yes}
            onSelect={props.onChange}
          />
          <VoteButton
            label={VOTE_ROW_COPY.maybeLabel}
            vote={InterestVote.Maybe}
            selected={value === InterestVote.Maybe}
            onSelect={props.onChange}
          />
          <VoteButton
            label={VOTE_ROW_COPY.noLabel}
            vote={InterestVote.No}
            selected={value === InterestVote.No}
            onSelect={props.onChange}
          />
        </div>
      )}
    </div>
  );
}
