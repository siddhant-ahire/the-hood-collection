import Link from "next/link";

export default function NotFound() {
  return <main className="grid min-h-[65vh] place-items-center px-5 text-center"><div><p className="eyebrow">404 · Piece not found</p><h1 className="mt-4 text-5xl tracking-tightest">This one got away.</h1><Link href="/" className="mt-7 inline-block border-b border-ink pb-1 text-xs uppercase tracking-[0.12em]">Back to the collection</Link></div></main>;
}
