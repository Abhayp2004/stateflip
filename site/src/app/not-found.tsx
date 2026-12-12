import Link from "next/link";
export default function NotFound() {
  return <main id="content" className="container not-found">
    <p className="mono">State / Not found</p>
    <h1>404.</h1>
    <h2>An empty state.<br />For real this time.</h2>
    <p>This page isn’t in the tree. Let’s get you back to the app.</p>
    <Link href="/" className="button-primary">Back to StateFlip ↗</Link>
    <Link href="/docs" className="text-link ml-6">Read the Docs ↗</Link>
  </main>;
}
