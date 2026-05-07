"use client";

import { useState } from "react";
import { ethers } from "ethers";
import { useWeb3 } from "@/app/providers";

interface TxResult {
  hash: string;
  status: "pending" | "success" | "failed";
}

export default function SendTransaction() {
  const { account, signer } = useWeb3();
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txResult, setTxResult] = useState<TxResult | null>(null);

  const sendTx = async () => {
    setError(null);
    setTxResult(null);

    if (!signer) return;
    if (!ethers.utils.isAddress(to)) {
      setError("Invalid recipient address.");
      return;
    }
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) {
      setError("Enter a valid positive ETH amount.");
      return;
    }

    setIsSending(true);
    try {
      const tx = await signer.sendTransaction({
        to,
        value: ethers.utils.parseEther(amount),
      });
      setTxResult({ hash: tx.hash, status: "pending" });
      setTo("");
      setAmount("");

      const receipt = await tx.wait();
      setTxResult({
        hash: tx.hash,
        status: receipt.status === 1 ? "success" : "failed",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Transaction failed";
      setError(msg.length > 120 ? msg.slice(0, 120) + "…" : msg);
      setTxResult(null);
    } finally {
      setIsSending(false);
    }
  };

  if (!account) {
    return (
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
          Send ETH
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Connect your wallet to send transactions.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
        Send ETH
      </h2>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
            Recipient Address
          </label>
          <input
            type="text"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="0x…"
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
            Amount (ETH)
          </label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.001"
            min="0"
            step="0.001"
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
          />
        </div>

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        )}

        {txResult && (
          <div
            className={`rounded-lg px-4 py-3 text-sm ${
              txResult.status === "success"
                ? "bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400"
                : txResult.status === "failed"
                ? "bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400"
                : "bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400"
            }`}
          >
            <p className="font-medium capitalize">{txResult.status}</p>
            <p className="font-mono text-xs mt-1 break-all">{txResult.hash}</p>
          </div>
        )}

        <button
          onClick={sendTx}
          disabled={isSending || !to || !amount}
          className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2.5 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isSending ? "Sending…" : "Send"}
        </button>
      </div>
    </div>
  );
}
