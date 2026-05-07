"use client";

import { useWeb3 } from "@/app/providers";

const CHAIN_NAMES: Record<number, string> = {
  1: "Ethereum Mainnet",
  5: "Goerli Testnet",
  11155111: "Sepolia Testnet",
  137: "Polygon Mainnet",
  80001: "Mumbai Testnet",
  31337: "Hardhat Local",
};

function shortenAddress(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export default function WalletConnect() {
  const { account, chainId, balance, isConnecting, error, connectWallet, disconnectWallet } =
    useWeb3();

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
        Wallet
      </h2>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-700 dark:text-red-400">
          {error}
        </div>
      )}

      {account ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-500 dark:text-zinc-400">Address</span>
            <span
              className="font-mono text-sm text-zinc-800 dark:text-zinc-200"
              title={account}
            >
              {shortenAddress(account)}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-500 dark:text-zinc-400">Network</span>
            <span className="text-sm text-zinc-800 dark:text-zinc-200">
              {chainId ? (CHAIN_NAMES[chainId] ?? `Chain ${chainId}`) : "Unknown"}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-500 dark:text-zinc-400">ETH Balance</span>
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              {balance ? `${parseFloat(balance).toFixed(4)} ETH` : "Loading…"}
            </span>
          </div>

          <div className="pt-2">
            <button
              onClick={disconnectWallet}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
            >
              Disconnect
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={connectWallet}
          disabled={isConnecting}
          className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2.5 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isConnecting ? "Connecting…" : "Connect MetaMask"}
        </button>
      )}
    </div>
  );
}
