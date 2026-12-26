import { ArrowUpRight } from "lucide-react";
import { FORCED_STATES, type ForcedState } from "@/lib/stateflip/types";
import { StateArt } from "./state-art";
import { StateRibbon } from "./state-ribbon";

const descriptions = {
  loading: "The request is pending.",
  empty: "No members found.",
  error: "The request failed.",
  success: "All four members loaded.",
  partial: "Only two members loaded.",
};

export function StatesGallery({ active, onSelect }: {
  active: ForcedState;
  onSelect: (state: ForcedState) => void;
}) {
  return (
    <div className="state-gallery">
      <StateRibbon />
      {FORCED_STATES.map((state, index) =>
        <button type="button" className="study" key={state}
          aria-label={`Try ${state} in the live demo`}
          aria-pressed={state === active} onClick={() => onSelect(state)}>
          <span className="study-index mono">0{index + 1}<ArrowUpRight size={16} aria-hidden="true" /></span>
          <StateArt state={state} />
          <span className="study-title">{state}</span>
          <span className="study-caption">{descriptions[state]}</span>
        </button>
      )}
    </div>
  );
}
