"use client";

import { useEffect, useRef } from "react";

// The two prints share the same 2172 × 724 canvas. This path follows the
// ink in the foreground, including the hairpin just below the walker.
const trail = "M-12 731 C73 681 193 652 342 622 S670 553 670 529 C670 515 634 516 634 510 S698 492 758 481";
const arrival = .84;

function Flock() {
  return (
    <svg className="footer-flock" viewBox="0 0 120 48" fill="currentColor">
      {["translate(12 32) rotate(-12) scale(.82)", "translate(50 14) rotate(5)",
        "translate(66 43) rotate(8) scale(.63)", "translate(104 26) rotate(-10)"].map(transform => (
        <g key={transform} transform={transform}>
          <path className="wing" d="M0 0Q-6-8-15-7Q-5-4-1 2L0 3 1 2Q5-4 15-7Q6-8 0 0Z" />
        </g>
      ))}
    </svg>
  );
}

export function Landscape() {
  const scene = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = scene.current;
    if (!node) return;
    // Play one short pass on arrival. Only re-arm when the scene has left.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= arrival) node.setAttribute("data-arrived", "");
      else if (!entry.isIntersecting) node.removeAttribute("data-arrived");
    }, { threshold: [0, arrival] });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="footer-landscape" ref={scene} aria-hidden="true">
      <div className="footer-ridge">
        <svg className="trail" viewBox="0 464 780 260" fill="none" strokeLinecap="round">
          <path d={trail} pathLength="100" stroke="var(--signal)" strokeWidth="21" />
          <path d={trail} pathLength="100" stroke="#fff2bd" strokeWidth="7" />
          <path d={trail} pathLength="100" stroke="white" strokeWidth="9" />
        </svg>
      </div>
      <Flock />
    </div>
  );
}
