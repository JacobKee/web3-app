"use client";

import { useCallback, useEffect, useState } from "react";
import { ethers } from "ethers";
import { useWeb3 } from "@/app/providers";
import { SIMPLE_STORAGE_ABI, SIMPLE_STORAGE_ADDRESS } from "@/lib/contractABI";

export default function ContractInteraction() {
  const { account, signer, provider } = useWeb3();

  const [contractAddr, setContractAddr] = useState(SIMPLE_STORAGE_ADDRESS);
  const [storedMessage, setStoredMessage] = useState<string | null>(null);
  const [storedNumber, setStoredNumber] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [newNumber, setNewNumber] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isTxPending, setIsTxPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  const getReadContract = useCallback(() => {
    if (!provider || !contractAddr || !ethers.utils.isAddress(contractAddr)) return null;
    return new ethers.Contract(contractAddr, SIMPLE_STORAGE_ABI, provider);
  }, [provider, contractAddr]);

  const getWriteContract = useCallback(() => {
    if (!signer || !contractAddr || !ethers.utils.isAddress(contractAddr)) return null;
    return new ethers.Contract(contractAddr, SIMPLE_STORAGE_ABI, signer);
  }, [signer, contractAddr]);

  const fetchContractData = useCallback(async () => {
    const contract = getReadContract();
    if (!contract) return;
    setIsLoading(true);
    setError(null);
    try {
      const [msg, num] = await Promise.all([
        contract.getMessage(),
        contract.getNumber(),
      ]);
      setStoredMessage(msg as string);
      setStoredNumber((num as ethers.BigNumber).toString());
    } catch {
      setError("Could not read from contract. Is the address correct?");
      setStoredMessage(null);
      setStoredNumber(null);
    } finally {
      setIsLoading(false);
    }
  }, [getReadContract]);

  useEffect(() => {
    if (contractAddr && ethers.utils.isAddress(contractAddr) && provider) {
      fetchContractData();
    }
  }, [contractAddr, provider, fetchContractData]);

  const writeMessage = async () => {
    const contract = getWriteContract();
    if (!contract || !newMessage.trim()) return;
    setIsTxPending(true);
    setError(null);
    setTxHash(null);
    try {
      const tx = await contract.setMessage(newMessage.trim());
      setTxHash(tx.hash);
      await tx.wait();
      setNewMessage("");
      await fetchContractData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Transaction failed";
      setError(msg.length > 120 ? msg.slice(0, 120) + "…" : msg);
    } finally {
      setIsTxPending(false);
    }
  };

  const writeNumber = async () => {
    const contract = getWriteContract();
    const num = parseInt(newNumber, 10);
    if (!contract || isNaN(num) || num < 0) return;
    setIsTxPending(true);
    setError(null);
    setTxHash(null);
    try {
      const tx = await contract.setNumber(num);
      setTxHash(tx.hash);
      await tx.wait();
      setNewNumber("");
      await fetchContractData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Transaction failed";
      setError(msg.length > 120 ? msg.slice(0, 120) + "…" : msg);
    } finally {
      setIsTxPending(false);
    }
  };

  if (!account) {
    return (
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
          Smart Contract
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Connect your wallet to interact with the contract.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
        SimpleStorage Contract
      </h2>

      <div className="mb-4">
        <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
          Contract Address
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={contractAddr}
            onChange={(e) => setContractAddr(e.target.value)}
            placeholder="0x… (deploy with Hardhat first)"
            className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm font-mono text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
          />
          <button
            onClick={fetchContractData}
            disabled={isLoading}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 transition-colors"
          >
            {isLoading ? "…" : "Read"}
          </button>
        </div>
      </div>

      {error && (
        <p className="mb-3 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      {txHash && (
        <div className="mb-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 px-4 py-2 text-xs font-mono text-green-700 dark:text-green-400 break-all">
          Tx: {txHash}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800 px-4 py-3">
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">Stored Message</p>
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 break-all">
            {storedMessage ?? (isLoading ? "Loading…" : "—")}
          </p>
        </div>
        <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800 px-4 py-3">
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">Stored Number</p>
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {storedNumber ?? (isLoading ? "Loading…" : "—")}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
            Set Message
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="New message…"
              className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
            />
            <button
              onClick={writeMessage}
              disabled={isTxPending || !newMessage.trim()}
              className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isTxPending ? "…" : "Set"}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
            Set Number
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              value={newNumber}
              onChange={(e) => setNewNumber(e.target.value)}
              placeholder="42"
              min="0"
              className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
            />
            <button
              onClick={writeNumber}
              disabled={isTxPending || !newNumber}
              className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isTxPending ? "…" : "Set"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
