import { InterestVote } from "@/lib/types/interest-vote";
import type {
  PollOption,
  YesMaybeNoBallot,
  YesMaybeNoOptionTally,
} from "@/lib/types/poll";

const SCORE: Record<InterestVote, number> = {
  [InterestVote.Maybe]: 1,
  [InterestVote.No]: 0,
  [InterestVote.Yes]: 2,
};

/**
 * Tallies Yes/Maybe/No ballots per option, in option order. Votes for an option
 * that is no longer on the poll are ignored.
 */
export function tallyYesMaybeNo(
  options: PollOption[],
  ballots: YesMaybeNoBallot[],
): YesMaybeNoOptionTally[] {
  return options.map(({ optionId }) => {
    const voters = {
      yes: [] as string[],
      maybe: [] as string[],
      no: [] as string[],
    };
    for (const ballot of ballots) {
      const vote = ballot.votes[optionId];
      if (vote !== undefined) voters[vote].push(ballot.uid);
    }
    voters.yes.sort();
    voters.maybe.sort();
    voters.no.sort();
    return {
      optionId,
      counts: {
        yes: voters.yes.length,
        maybe: voters.maybe.length,
        no: voters.no.length,
      },
      voters,
      score:
        voters.yes.length * SCORE[InterestVote.Yes] +
        voters.maybe.length * SCORE[InterestVote.Maybe],
    };
  });
}
