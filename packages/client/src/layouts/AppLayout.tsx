import { Link, Outlet } from "react-router";

export function AppLayout() {
  return (
    <div className="min-h-screen bg-canvas text-sm text-ink">
      <header className="border-b border-line bg-subtle px-6 py-4">
        <Link to="/" className="text-base font-semibold">
          CodeCompass
        </Link>
      </header>
      <main className="mx-auto max-w-5xl p-6">
        <Outlet />
      </main>
    </div>
  );
}
