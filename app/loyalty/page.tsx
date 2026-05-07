import Link from "next/link";
import LoyaltyApp from "@/app/components/LoyaltyApp";

export default function LoyaltyPage() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="mx-auto max-w-2xl px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Loyalty Rewards</h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Points · Tiers · Redemption
            </p>
          </div>
          <Link
            href="/"
            className="text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
          >
            ← Back
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8">
        <LoyaltyApp />
      </main>
    </div>
  );
}
