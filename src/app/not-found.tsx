import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <p className="text-sm font-semibold text-primary-strong">404</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">This page doesn&apos;t exist</h1>
        <Link href="/" className="mt-4 inline-block text-sm font-semibold text-primary-strong hover:underline">
          Back to your savings
        </Link>
      </div>
    </main>
  );
}
