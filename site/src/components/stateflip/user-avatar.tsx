/* Each portrait is drawn on the same 18px grid as the preview icons. */
const portraits = {
  u1: {
    backdrop: "#efb498", skin: "#ffcfab", shirt: "#dc5428", hair: "#382323",
    style: <path d="M3 15V7h1V5h1V4h2V3h5v1h2v2h1v9h-3v-3h1V8h-2V7h-1V6H9v1H8v1H6v2H5v5Z" />,
  },
  u2: {
    backdrop: "#afcbd9", skin: "#f5bf90", shirt: "#3b638a", hair: "#804628",
    style: <path d="M4 9V6H3V4h2V3h2V2h5v1h2v1h1v2h-1v3h-1V6h-2v1H6v2Zm2 2h1v1h4v-1h2v2h-2v1H8v-1H6Z" />,
  },
  u3: {
    backdrop: "#c2b1df", skin: "#c4815c", shirt: "#7950a3", hair: "#291e23",
    style: <path d="M2 14v-4h1V6h1V4h2V3h2V2h4v1h2v2h1v2h1v7h-4v-2h1V8h-2V7H9V6H8v1H7v1H6v4h1v2Z" />,
  },
  u4: {
    backdrop: "#bbcf9e", skin: "#e1a478", shirt: "#496445", hair: "#402e24",
    style: <path d="M4 9V7H3V4h2V3h2V2h2v1h2V2h2v2h2v3h-1v2h-1V7h-2V6h-1v1H8V6H6v3Z" />,
  },
};

export function UserAvatar({ id, initials }: { id: string; initials: string }) {
  const portrait = portraits[id as keyof typeof portraits];
  if (!portrait) return <span aria-hidden="true" className="demo-avatar">{initials}</span>;
  const { backdrop, skin, hair, shirt, style } = portrait;

  return (
    <svg className="demo-avatar" aria-hidden="true" viewBox="0 0 18 18" shapeRendering="crispEdges">
      <path fill={backdrop} d="M0 0h18v18H0Z" />
      <path fill={hair} d="M5 6h9v5h-1v2h-2v2H7v-2H6v-2H5Z" />
      <path fill={shirt} d="M2 18v-2h2v-1h2v-1h6v1h2v1h2v2Z" />
      <path fill={skin} d="M6 5h7v7h-2v1h-1v2H8v-3H6v-1H5V9h1Z" />
      <g fill={hair}>{style}<path d="M8 9h1v1H8zm4 0h1v1h-1z" /></g>
      <path fill="#903e33" d="M10 11h1v1h-1Z" />
      {id === "u4" && <path stroke={hair} strokeWidth=".6" fill="none" d="M5 9h2V8h3v2H7V9m3 0h1V8h3v2h-3V9" />}
    </svg>
  );
}
