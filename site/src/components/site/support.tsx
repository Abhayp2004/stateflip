import { Coffee } from "lucide-react";
import "./support.css";

const BUY_ME_A_COFFEE = "https://buymeacoffee.com/parekhabha6";

/** Support StateFlip — a plain link out to Buy Me a Coffee. */
export function Support() {
  return (
    <section className="support" aria-labelledby="support-title">
      <div className="support-copy">
        <p className="support-lead" id="support-title">
          Support StateFlip
        </p>
        <p className="support-note">
          StateFlip is free and MIT licensed. A coffee pays for the domain and
          the time that goes into it.
        </p>
      </div>
      <a
        className="support-button"
        href={BUY_ME_A_COFFEE}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Coffee size={16} aria-hidden="true" />
        Buy me a coffee
      </a>
    </section>
  );
}
