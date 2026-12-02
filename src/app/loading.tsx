export default function Loading() {
  return <main className="mx-auto min-h-[60vh] max-w-[1440px] px-5 py-16 md:px-10"><div className="h-8 w-48 animate-pulse bg-line" /><div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">{Array.from({ length: 8 }).map((_, index) => <div key={index} className="aspect-[4/5] animate-pulse bg-line" />)}</div></main>;
}
