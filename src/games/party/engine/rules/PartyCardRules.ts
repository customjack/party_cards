import { StageDealer } from "./dealing/StageDealer";
import { ReactionRules } from "./reactions/ReactionRules";
import { SubmissionRules } from "./answers/SubmissionRules";
import { DiscardRules } from "./answers/DiscardRules";

export class PartyCardRules {
  readonly stages: StageDealer;
  readonly submissions: SubmissionRules;
  readonly discards: DiscardRules;
  readonly reactions: ReactionRules;

  constructor(parts: Partial<PartyCardRules> = {}) {
    this.stages = parts.stages ?? new StageDealer();
    this.submissions = parts.submissions ?? new SubmissionRules();
    this.discards = parts.discards ?? new DiscardRules();
    this.reactions = parts.reactions ?? new ReactionRules();
  }
}
