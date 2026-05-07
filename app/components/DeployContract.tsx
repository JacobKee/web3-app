"use client";

import { useState } from "react";
import { ethers } from "ethers";
import { useWeb3 } from "@/app/providers";
import { SIMPLE_STORAGE_ABI, SIMPLE_STORAGE_BYTECODE } from "@/lib/contractABI";

interface DeployedContract {
  address: string;
  txHash: string;
  initialMessage: string;
  deployer: string;
}

export default function DeployContract() {
  const { account, signer } = useWeb3();
  const [initialMessage, setInitialMessage] = useState("");
  const [isDeploying, setIsDeploying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deployed, setDeployed] = useState<DeployedContract | null>(null);
  const [copied, setCopied] = useState(false);

  const bytecodeReady = SIMPLE_STORAGE_BYTECODE.length > 0;

  const deploy = async () => {
    if (!signer || !bytecodeReady) return;
    setError(null);
    setDeployed(null);
    setIsDeploying(true);

    try {
      const factory = new ethers.ContractFactory(
        SIMPLE_STORAGE_ABI,
        SIMPLE_STORAGE_BYTECODE,
        signer
      );
      const contract = await factory.deploy(initialMessage || "Hello from SimpleStorage!");
      await contract.deployed();

      const deployer = await signer.getAddress();
      setDeployed({
        address: contract.address,
        txHash: contract.deployTransaction.hash,
        initialMessage: initialMessage || "Hello from SimpleStorage!",
        deployer,
      });
      setInitialMessage("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Deployment failed";
      setError(msg.length > 150 ? msg.slice(0, 150) + "…" : msg);
    } finally {
      setIsDeploying(false);
    }
  };

  const copyAddress = async (address: string) => {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!account) {
    return (
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
          Deploy Contract
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Connect your wallet to deploy a new contract.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Deploy Contract
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Deploys a new instance of SimpleStorage onto the current network
          </p>
        </div>
      </div>

      {!bytecodeReady && (
        <div className="mb-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm text-amber-700 dark:text-amber-400">
          <p className="font-medium mb-1">Bytecode not set</p>
          <ol className="list-decimal list-inside space-y-1 text-xs">
            <li>Run <code className="font-mono bg-amber-100 dark:bg-amber-900/40 px-1 rounded">npm run compile</code></li>
            <li>
              Open{" "}
              <code className="font-mono bg-amber-100 dark:bg-amber-900/40 px-1 rounded">
                artifacts/contracts/SimpleStorage.sol/SimpleStorage.json
              </code>
            </li>
            <li>
              Copy the <code className="font-mono bg-amber-100 dark:bg-amber-900/40 px-1 rounded">bytecode</code> value into{" "}
              <code className="font-mono bg-amber-100 dark:bg-amber-900/40 px-1 rounded">
                SIMPLE_STORAGE_BYTECODE
              </code>{" "}
              in <code className="font-mono bg-amber-100 dark:bg-amber-900/40 px-1 rounded">lib/contractABI.ts</code>
            </li>
          </ol>
        </div>
      )}

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
            Initial Message
          </label>
          <input
            type="text"
            value={initialMessage}
            onChange={(e) => setInitialMessage(e.target.value)}
            placeholder="Hello from SimpleStorage!"
            disabled={!bytecodeReady}
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500 disabled:opacity-50"
          />
          <p className="mt-1 text-xs text-zinc-400">
            Passed to the constructor — stored as the first message on-chain.
          </p>
        </div>

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        )}

        {deployed && (
          <div className="rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 px-4 py-4 space-y-2">
            <p className="text-sm font-medium text-green-700 dark:text-green-400">
              Contract deployed successfully
            </p>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Address</span>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono text-zinc-800 dark:text-zinc-200 truncate">
                    {deployed.address}
                  </span>
                  <button
                    onClick={() => copyAddress(deployed.address)}
                    className="shrink-0 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                    title="Copy address"
                  >
                    {copied ? "✓" : "⎘"}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Tx hash</span>
                <span className="font-mono text-zinc-800 dark:text-zinc-200 truncate">
                  {deployed.txHash}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-zinc-500 dark:text-zinc-400 shrink-0">Initial message</span>
                <span className="text-zinc-800 dark:text-zinc-200 truncate">
                  {deployed.initialMessage}
                </span>
              </div>
            </div>

            <p className="text-xs text-green-600 dark:text-green-500 pt-1">
              Paste the address above into the &quot;Contract Address&quot; field in the Smart Contract panel to interact with it.
            </p>
          </div>
        )}

        <button
          onClick={deploy}
          disabled={isDeploying || !bytecodeReady}
          className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2.5 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isDeploying ? "Deploying… (confirm in MetaMask)" : "Deploy New Contract"}
        </button>
      </div>
    </div>
  );
}
