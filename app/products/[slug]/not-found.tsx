import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f5f5f2] px-5 text-center">
      <h1 className="text-4xl font-black uppercase">Product Not Found</h1>
      <p className="mt-3 text-sm text-black/50">
        This sneaker may have been removed or does not exist.
      </p>
      <Link
        href="/"
        className="mt-7 bg-black px-7 py-4 text-xs font-black uppercase text-white"
      >
        Back to Shop
      </Link>
    </main>
  );
}