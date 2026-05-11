import Link from "next/link";
import WalletConnect from "./components/WalletConnect";
import TokenDisplay from "./components/TokenDisplay";
import SendTransaction from "./components/SendTransaction";
import DeployContract from "./components/DeployContract";
import ContractInteraction from "./components/ContractInteraction";

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Web3 App</h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              MetaMask · Tokens · Transactions · Smart Contracts
            </p>
          </div>
          <div className="flex gap-4">
            <Link
              href="/game"
              className="text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
            >
              RPS Game →
            </Link>
            <Link
              href="/loyalty"
              className="text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
            >
              Loyalty →
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <WalletConnect />
          <SendTransaction />
        </div>

        <TokenDisplay />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <DeployContract />
          <ContractInteraction />
        </div>
      </main>
    </div>
  );
}
