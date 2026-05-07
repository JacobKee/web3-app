"use client";

import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { useWeb3 } from "@/app/providers";
import { LOYALTY_REWARDS_ABI, LOYALTY_REWARDS_ADDRESS } from "@/lib/contractABI";

const TIER_STYLES: Record<string, string> = {
  None: "text-zinc-500 bg-zinc-100 dark:bg-zinc-800",
  Bronze: "text-amber-700 bg-amber-100 dark:bg-amber-900/30",
  Silver: "text-slate-600 bg-slate-200 dark:bg-slate-700",
  Gold: "text-yellow-700 bg-yellow-100 dark:bg-yellow-900/30",
  Platinum: "text-blue-700 bg-blue-100 dark:bg-blue-900/30",
};

interface MemberData {
  points: string;
  totalEarned: string;
  totalRedeemed: string;
  tier: string;
}

export default function LoyaltyApp() {
  const { account, signer, provider } = useWeb3();
  const contractAddress = LOYALTY_REWARDS_ADDRESS;

  const [isOwner, setIsOwner] = useState(false);
  const [memberData, setMemberData] = useState<MemberData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [awardAddress, setAwardAddress] = useState("");
  const [awardPoints, setAwardPoints] = useState("");
  const [awardReason, setAwardReason] = useState("");
  const [isAwarding, setIsAwarding] = useState(false);
  const [awardError, setAwardError] = useState<string | null>(null);
  const [awardSuccess, setAwardSuccess] = useState(false);

  const [redeemAmount, setRedeemAmount] = useState("");
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemSuccess, setRedeemSuccess] = useState(false);

  const loadMemberData = useCallback(async () => {
    if (!provider || !account || !contractAddress) return;
    setIsLoading(true);
    setLoadError(null);
    try {
      const contract = new ethers.Contract(contractAddress, LOYALTY_REWARDS_ABI, provider);
      const [points, totalEarned, totalRedeemed] = await contract.getMember(account);
      const tier = await contract.getTier(account);
      const owner: string = await contract.owner();
      setIsOwner(owner.toLowerCase() === account.toLowerCase());
      setMemberData({
        points: points.toString(),
        totalEarned: totalEarned.toString(),
        totalRedeemed: totalRedeemed.toString(),
        tier,
      });
    } catch {
      setLoadError("Could not load contract data. Check NEXT_PUBLIC_LOYALTY_ADDRESS in .env.local.");
      setMemberData(null);
    } finally {
      setIsLoading(false);
    }
  }, [provider, account, contractAddress]);

  useEffect(() => {
    loadMemberData();
  }, [loadMemberData]);

  const awardPointsFn = async () => {
    if (!signer || !contractAddress) return;
    setIsAwarding(true);
    setAwardError(null);
    setAwardSuccess(false);
    try {
      const contract = new ethers.Contract(contractAddress, LOYALTY_REWARDS_ABI, signer);
      const tx = await contract.awardPoints(awardAddress, Number(awardPoints), awardReason);
      await tx.wait();
      setAwardSuccess(true);
      setAwardAddress("");
      setAwardPoints("");
      setAwardReason("");
      await loadMemberData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Transaction failed";
      setAwardError(msg.length > 150 ? msg.slice(0, 150) + "…" : msg);
    } finally {
      setIsAwarding(false);
    }
  };

  const redeemPointsFn = async () => {
    if (!signer || !contractAddress) return;
    setIsRedeeming(true);
    setRedeemError(null);
    setRedeemSuccess(false);
    try {
      const contract = new ethers.Contract(contractAddress, LOYALTY_REWARDS_ABI, signer);
      const tx = await contract.redeemPoints(Number(redeemAmount));
      await tx.wait();
      setRedeemSuccess(true);
      setRedeemAmount("");
      await loadMemberData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Transaction failed";
      setRedeemError(msg.length > 150 ? msg.slice(0, 150) + "…" : msg);
    } finally {
      setIsRedeeming(false);
    }
  };

  if (!contractAddress) {
    return (
      <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-6 shadow-sm">
        <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-1">Contract address not set</p>
        <ol className="list-decimal list-inside space-y-1 text-xs text-amber-600 dark:text-amber-500">
          <li>Deploy the contract once using the main page or <code className="font-mono bg-amber-100 dark:bg-amber-900/40 px-1 rounded">npm run deploy:local</code></li>
          <li>Copy the deployed address</li>
          <li>Add it to <code className="font-mono bg-amber-100 dark:bg-amber-900/40 px-1 rounded">.env.local</code> as <code className="font-mono bg-amber-100 dark:bg-amber-900/40 px-1 rounded">NEXT_PUBLIC_LOYALTY_ADDRESS=0x...</code></li>
          <li>Restart the dev server</li>
        </ol>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center shadow-sm">
        <p className="text-zinc-500 dark:text-zinc-400">Connect your wallet to use the loyalty program.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Member Stats */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Your Membership</h2>
          <button
            onClick={loadMemberData}
            className="text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
          >
            Refresh
          </button>
        </div>

        {isLoading ? (
          <p className="text-sm text-zinc-500">Loading…</p>
        ) : loadError ? (
          <p className="text-sm text-red-600 dark:text-red-400">{loadError}</p>
        ) : memberData ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${TIER_STYLES[memberData.tier] ?? TIER_STYLES.None}`}>
                {memberData.tier}
              </span>
              <span className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">
                {memberData.points} <span className="text-base font-normal text-zinc-500">pts</span>
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800 px-4 py-3">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Total Earned</p>
                <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">{memberData.totalEarned}</p>
              </div>
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800 px-4 py-3">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Total Redeemed</p>
                <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">{memberData.totalRedeemed}</p>
              </div>
            </div>
            <p className="text-xs text-zinc-400">
              Tiers by total earned — Bronze: 100 · Silver: 1,000 · Gold: 5,000 · Platinum: 10,000
            </p>
          </div>
        ) : null}
      </div>

      {/* Redeem Points */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">Redeem Points</h2>
        <div className="flex gap-2">
          <input
            type="number"
            min="1"
            value={redeemAmount}
            onChange={(e) => setRedeemAmount(e.target.value)}
            placeholder="Points to redeem"
            className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
          />
          <button
            onClick={redeemPointsFn}
            disabled={isRedeeming || !redeemAmount}
            className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isRedeeming ? "Redeeming…" : "Redeem"}
          </button>
        </div>
        {redeemError && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{redeemError}</p>}
        {redeemSuccess && <p className="mt-2 text-sm text-emerald-600 dark:text-emerald-400">Points redeemed successfully.</p>}
      </div>

      {/* Admin: Award Points (owner only) */}
      {isOwner && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-1">Award Points</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">Owner only</p>
          <div className="space-y-3">
            <input
              type="text"
              value={awardAddress}
              onChange={(e) => setAwardAddress(e.target.value)}
              placeholder="Member wallet address (0x...)"
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
            />
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                value={awardPoints}
                onChange={(e) => setAwardPoints(e.target.value)}
                placeholder="Points"
                className="w-28 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
              />
              <input
                type="text"
                value={awardReason}
                onChange={(e) => setAwardReason(e.target.value)}
                placeholder="Reason (e.g. Purchase $50)"
                className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
              />
            </div>
            {awardError && <p className="text-sm text-red-600 dark:text-red-400">{awardError}</p>}
            {awardSuccess && <p className="text-sm text-emerald-600 dark:text-emerald-400">Points awarded successfully.</p>}
            <button
              onClick={awardPointsFn}
              disabled={isAwarding || !awardAddress || !awardPoints || !awardReason}
              className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2.5 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isAwarding ? "Awarding… (confirm in MetaMask)" : "Award Points"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
