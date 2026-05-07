"use client";

import { useState } from "react";
import { ethers } from "ethers";
import { useWeb3 } from "@/app/providers";
import { ERC20_ABI } from "@/lib/contractABI";

interface TokenInfo {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  balance: string;
}

export default function TokenDisplay() {
  const { account, provider } = useWeb3();
  const [tokenAddress, setTokenAddress] = useState("");
  const [tokens, setTokens] = useState<TokenInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addToken = async () => {
    if (!provider || !account) return;
    if (!ethers.utils.isAddress(tokenAddress)) {
      setError("Invalid contract address.");
      return;
    }
    if (tokens.some((t) => t.address.toLowerCase() === tokenAddress.toLowerCase())) {
      setError("Token already added.");
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      const contract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
      const [name, symbol, decimals, rawBalance] = await Promise.all([
        contract.name(),
        contract.symbol(),
        contract.decimals(),
        contract.balanceOf(account),
      ]);
      const balance = ethers.utils.formatUnits(rawBalance, decimals);
      setTokens((prev) => [
        ...prev,
        { address: tokenAddress, name, symbol, decimals, balance },
      ]);
      setTokenAddress("");
    } catch {
      setError("Could not load token. Make sure the address is a valid ERC-20 contract.");
    } finally {
      setIsLoading(false);
    }
  };

  const removeToken = (address: string) => {
    setTokens((prev) => prev.filter((t) => t.address !== address));
  };

  if (!account) {
    return (
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">Tokens</h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Connect your wallet to view tokens.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
        ERC-20 Tokens
      </h2>

      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={tokenAddress}
          onChange={(e) => setTokenAddress(e.target.value)}
          placeholder="Token contract address (0x…)"
          className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
        />
        <button
          onClick={addToken}
          disabled={isLoading || !tokenAddress}
          className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? "Loading…" : "Add"}
        </button>
      </div>

      {error && (
        <p className="mb-3 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      {tokens.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No tokens added yet. Paste an ERC-20 contract address above.
        </p>
      ) : (
        <ul className="space-y-2">
          {tokens.map((token) => (
            <li
              key={token.address}
              className="flex items-center justify-between rounded-lg bg-zinc-50 dark:bg-zinc-800 px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {token.name}{" "}
                  <span className="text-zinc-500 dark:text-zinc-400">({token.symbol})</span>
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                  {token.address.slice(0, 10)}…{token.address.slice(-6)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {parseFloat(token.balance).toFixed(4)} {token.symbol}
                </span>
                <button
                  onClick={() => removeToken(token.address)}
                  className="text-zinc-400 hover:text-red-500 transition-colors text-xs"
                  title="Remove token"
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
