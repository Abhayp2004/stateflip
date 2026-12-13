// Minimal declarations so the wrappers compile without installing next or react-router.
declare module 'next/navigation' {
  export function usePathname(): string | null;
}
declare module 'react-router' {
  export function useLocation(): { pathname: string };
}
