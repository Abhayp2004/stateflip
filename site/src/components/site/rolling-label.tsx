/** One accessible label; its decorative twin rolls into place on hover/focus. */
export function RollingLabel({ children }: { children: string }) {
  return <span className="rolling-label"><span>{children}</span><span aria-hidden="true">{children}</span></span>;
}
