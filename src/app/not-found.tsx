import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="eyebrow">404</p>
        <h1 className="display mt-4 text-5xl">Page not found</h1>
        <p className="mt-4 text-muted">That page doesn&apos;t exist or has moved.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="btn-primary">
            Home
          </Link>
          <Link href="/book" className="btn-outline">
            Book an appointment
          </Link>
        </div>
      </div>
    </div>
  );
}
