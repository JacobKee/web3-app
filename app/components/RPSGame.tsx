"use client";

import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { useWeb3 } from "@/app/providers";
import { RPS_ABI, RPS_ADDRESS } from "@/lib/contractABI";

const MOVES = ["Rock", "Paper", "Scissors"] as const;
const MOVE_VALUES = [1, 2, 3]; // enum: Rock=1, Paper=2, Scissors=3

// Phase enum: 0=WaitingForPlayer, 1=WaitingForReveals, 2=Finished
// Move enum:  0=None, 1=Rock, 2=Paper, 3=Scissors

interface GameData {
  id: number;
  player1: string;
  player2: string;
  stake: ethers.BigNumber;
  phase: number;
  move1: number;
  move2: number;
  revealDeadline: number;
}

interface SavedMove {
  move: number;
  secret: string;
}

function shortAddr(addr: string): string {
  if (!addr || addr === ethers.constants.AddressZero) return "—";
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function makeCommit(moveEnum: number, secret: string): string {
  const secretBytes32 = ethers.utils.id(secret);
  return ethers.utils.solidityKeccak256(["uint8", "bytes32"], [moveEnum, secretBytes32]);
}

function getMoveLabel(move: number): string {
  if (move === 0) return "—";
  return MOVES[move - 1];
}

function getResult(game: GameData, account: string): string | null {
  if (game.phase !== 2) return null;
  const isP1 = game.player1.toLowerCase() === account.toLowerCase();
  const myMove = isP1 ? game.move1 : game.move2;
  const theirMove = isP1 ? game.move2 : game.move1;

  if (myMove === 0 && theirMove === 0) return "Draw (both timed out — refunded)";
  if (myMove !== 0 && theirMove === 0) return "Win (opponent timed out)";
  if (myMove === 0 && theirMove !== 0) return "Lose (you timed out)";
  if (myMove === theirMove) return "Draw";

  const wins =
    (myMove === 1 && theirMove === 3) ||
    (myMove === 2 && theirMove === 1) ||
    (myMove === 3 && theirMove === 2);
  return wins ? "Win" : "Lose";
}

function MoveSelector({
  selected,
  onSelect,
}: {
  selected: number | null;
  onSelect: (i: number) => void;
}) {
  return (
    <div className="flex gap-2">
      {MOVES.map((m, i) => (
        <button
          key={m}
          onClick={() => onSelect(i)}
          className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
            selected === i
              ? "border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
              : "border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-zinc-500 dark:hover:border-zinc-400"
          }`}
        >
          {m}
        </button>
      ))}
    </div>
  );
}

export default function RPSGame() {
  const { account, signer, provider } = useWeb3();
  const contractAddress = RPS_ADDRESS;

  const [games, setGames] = useState<GameData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [createMoveIdx, setCreateMoveIdx] = useState<number | null>(null);
  const [createSecret, setCreateSecret] = useState("");
  const [createStake, setCreateStake] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<number | null>(null);

  const [joiningId, setJoiningId] = useState<number | null>(null);
  const [joinMoveIdx, setJoinMoveIdx] = useState<number | null>(null);
  const [joinSecret, setJoinSecret] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const [revealingId, setRevealingId] = useState<number | null>(null);
  const [revealMoveIdx, setRevealMoveIdx] = useState<number | null>(null);
  const [revealSecret, setRevealSecret] = useState("");
  const [isRevealing, setIsRevealing] = useState(false);
  const [revealError, setRevealError] = useState<string | null>(null);

  const lsKey = useCallback(
    (gameId: number) => `rps_${contractAddress}_${gameId}_${account?.toLowerCase()}`,
    [contractAddress, account]
  );

  const getSaved = useCallback(
    (gameId: number): SavedMove | null => {
      try {
        return JSON.parse(localStorage.getItem(lsKey(gameId)) ?? "null");
      } catch {
        return null;
      }
    },
    [lsKey]
  );

  const loadGames = useCallback(async () => {
    if (!provider || !account || !contractAddress) return;
    setIsLoading(true);
    setLoadError(null);
    try {
      const contract = new ethers.Contract(contractAddress, RPS_ABI, provider);

      const openIds: ethers.BigNumber[] = await contract.getOpenGames();

      const [createdEvents, joinedEvents] = await Promise.all([
        contract.queryFilter(contract.filters.GameCreated(null, account)),
        contract.queryFilter(contract.filters.GameJoined(null, account)),
      ]);

      const allIds = new Set<number>([
        ...openIds.map((id) => id.toNumber()),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ...createdEvents.map((e: any) => e.args.gameId.toNumber()),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ...joinedEvents.map((e: any) => e.args.gameId.toNumber()),
      ]);

      const list = await Promise.all(
        Array.from(allIds).map(async (id) => {
          const [p1, p2, stake, phase, m1, m2, deadline] = await contract.getGame(id);
          return {
            id,
            player1: p1 as string,
            player2: p2 as string,
            stake: stake as ethers.BigNumber,
            phase: phase as number,
            move1: m1 as number,
            move2: m2 as number,
            revealDeadline: (deadline as ethers.BigNumber).toNumber(),
          } satisfies GameData;
        })
      );

      setGames(list.sort((a, b) => b.id - a.id));
    } catch {
      setLoadError("Could not load games. Check NEXT_PUBLIC_RPS_ADDRESS in .env.local.");
    } finally {
      setIsLoading(false);
    }
  }, [provider, account, contractAddress]);

  useEffect(() => {
    loadGames();
  }, [loadGames]);

  const createGame = async () => {
    if (!signer || createMoveIdx === null || !createSecret || !createStake) return;
    setIsCreating(true);
    setCreateError(null);
    setCreateSuccess(null);
    try {
      const contract = new ethers.Contract(contractAddress, RPS_ABI, signer);
      const moveEnum = MOVE_VALUES[createMoveIdx];
      const commit = makeCommit(moveEnum, createSecret);
      const tx = await contract.createGame(commit, {
        value: ethers.utils.parseEther(createStake),
      });
      const receipt = await tx.wait();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const event = receipt.events?.find((e: any) => e.event === "GameCreated");
      const gameId: number = event?.args?.gameId?.toNumber() ?? 0;
      localStorage.setItem(lsKey(gameId), JSON.stringify({ move: moveEnum, secret: createSecret }));
      setCreateSuccess(gameId);
      setCreateMoveIdx(null);
      setCreateSecret("");
      setCreateStake("");
      await loadGames();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Transaction failed";
      setCreateError(msg.length > 150 ? msg.slice(0, 150) + "…" : msg);
    } finally {
      setIsCreating(false);
    }
  };

  const joinGame = async (gameId: number, stake: ethers.BigNumber) => {
    if (!signer || joinMoveIdx === null || !joinSecret) return;
    setIsJoining(true);
    setJoinError(null);
    try {
      const contract = new ethers.Contract(contractAddress, RPS_ABI, signer);
      const moveEnum = MOVE_VALUES[joinMoveIdx];
      const commit = makeCommit(moveEnum, joinSecret);
      const tx = await contract.joinGame(gameId, commit, { value: stake });
      await tx.wait();
      localStorage.setItem(lsKey(gameId), JSON.stringify({ move: moveEnum, secret: joinSecret }));
      setJoiningId(null);
      setJoinMoveIdx(null);
      setJoinSecret("");
      await loadGames();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Transaction failed";
      setJoinError(msg.length > 150 ? msg.slice(0, 150) + "…" : msg);
    } finally {
      setIsJoining(false);
    }
  };

  const revealMove = async (gameId: number) => {
    if (!signer || revealMoveIdx === null || !revealSecret) return;
    setIsRevealing(true);
    setRevealError(null);
    try {
      const contract = new ethers.Contract(contractAddress, RPS_ABI, signer);
      const moveEnum = MOVE_VALUES[revealMoveIdx];
      const secretBytes32 = ethers.utils.id(revealSecret);
      const tx = await contract.reveal(gameId, moveEnum, secretBytes32);
      await tx.wait();
      setRevealingId(null);
      setRevealMoveIdx(null);
      setRevealSecret("");
      await loadGames();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Transaction failed";
      setRevealError(msg.length > 150 ? msg.slice(0, 150) + "…" : msg);
    } finally {
      setIsRevealing(false);
    }
  };

  const cancelGame = async (gameId: number) => {
    if (!signer) return;
    try {
      const contract = new ethers.Contract(contractAddress, RPS_ABI, signer);
      const tx = await contract.cancelGame(gameId);
      await tx.wait();
      await loadGames();
    } catch {
      // ignore — gas error means it's already joined
    }
  };

  const claimTimeout = async (gameId: number) => {
    if (!signer) return;
    try {
      const contract = new ethers.Contract(contractAddress, RPS_ABI, signer);
      const tx = await contract.claimTimeout(gameId);
      await tx.wait();
      await loadGames();
    } catch {
      // ignore
    }
  };

  const myGames = games.filter(
    (g) =>
      g.player1.toLowerCase() === account?.toLowerCase() ||
      g.player2.toLowerCase() === account?.toLowerCase()
  );

  const openGames = games.filter(
    (g) =>
      g.phase === 0 && g.player1.toLowerCase() !== account?.toLowerCase()
  );

  if (!contractAddress) {
    return (
      <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-6">
        <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-2">
          Contract address not set
        </p>
        <ol className="list-decimal list-inside space-y-1 text-xs text-amber-600 dark:text-amber-500">
          <li>
            Run{" "}
            <code className="font-mono bg-amber-100 dark:bg-amber-900/40 px-1 rounded">
              npm run compile && npm run deploy:rps
            </code>
          </li>
          <li>
            Add the address to{" "}
            <code className="font-mono bg-amber-100 dark:bg-amber-900/40 px-1 rounded">
              .env.local
            </code>{" "}
            as{" "}
            <code className="font-mono bg-amber-100 dark:bg-amber-900/40 px-1 rounded">
              NEXT_PUBLIC_RPS_ADDRESS=0x...
            </code>
          </li>
          <li>Restart the dev server</li>
        </ol>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center">
        <p className="text-zinc-500 dark:text-zinc-400">Connect your wallet to play.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Create Game */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
          Create Game
        </h2>
        <div className="space-y-3">
          <MoveSelector selected={createMoveIdx} onSelect={setCreateMoveIdx} />
          <input
            type="text"
            value={createSecret}
            onChange={(e) => setCreateSecret(e.target.value)}
            placeholder="Secret word — remember this to reveal your move later"
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
          />
          <div className="flex gap-2">
            <input
              type="number"
              step="0.001"
              min="0.001"
              value={createStake}
              onChange={(e) => setCreateStake(e.target.value)}
              placeholder="Stake (ETH)"
              className="w-36 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
            />
            <button
              onClick={createGame}
              disabled={isCreating || createMoveIdx === null || !createSecret || !createStake}
              className="flex-1 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isCreating ? "Creating… (confirm in MetaMask)" : "Create Game"}
            </button>
          </div>
          {createError && (
            <p className="text-sm text-red-600 dark:text-red-400">{createError}</p>
          )}
          {createSuccess !== null && (
            <p className="text-sm text-emerald-600 dark:text-emerald-400">
              Game #{createSuccess} created. Share the game ID with your opponent.
            </p>
          )}
        </div>
      </div>

      {/* My Games */}
      {myGames.length > 0 && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">My Games</h2>
            <button
              onClick={loadGames}
              className="text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
            >
              Refresh
            </button>
          </div>
          <div className="space-y-4">
            {myGames.map((game) => {
              const isP1 = game.player1.toLowerCase() === account.toLowerCase();
              const iRevealed = isP1 ? game.move1 !== 0 : game.move2 !== 0;
              const theyRevealed = isP1 ? game.move2 !== 0 : game.move1 !== 0;
              const saved = getSaved(game.id);
              const result = getResult(game, account);
              const timeoutReached =
                game.revealDeadline > 0 &&
                Math.floor(Date.now() / 1000) > game.revealDeadline;

              return (
                <div
                  key={game.id}
                  className="rounded-lg bg-zinc-50 dark:bg-zinc-800 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      Game #{game.id}
                    </span>
                    <span className="text-xs text-zinc-500">
                      {ethers.utils.formatEther(game.stake)} ETH stake
                    </span>
                  </div>
                  <div className="text-xs text-zinc-500 space-y-0.5">
                    <p>You: {shortAddr(account)} {isP1 ? "(P1)" : "(P2)"}</p>
                    <p>Opponent: {shortAddr(isP1 ? game.player2 : game.player1)}</p>
                  </div>

                  {/* WaitingForPlayer — I'm the creator */}
                  {game.phase === 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-zinc-500">Waiting for opponent to join…</span>
                      <button
                        onClick={() => cancelGame(game.id)}
                        className="text-xs text-red-500 hover:text-red-700 transition-colors"
                      >
                        Cancel & Refund
                      </button>
                    </div>
                  )}

                  {/* WaitingForReveals — need to reveal */}
                  {game.phase === 1 && !iRevealed && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                        Reveal your move
                      </p>
                      {revealingId === game.id ? (
                        <div className="space-y-2">
                          <MoveSelector
                            selected={revealMoveIdx}
                            onSelect={setRevealMoveIdx}
                          />
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={revealSecret}
                              onChange={(e) => setRevealSecret(e.target.value)}
                              placeholder="Your secret word"
                              className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
                            />
                            <button
                              onClick={() => revealMove(game.id)}
                              disabled={isRevealing || revealMoveIdx === null || !revealSecret}
                              className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                              {isRevealing ? "Confirming…" : "Reveal"}
                            </button>
                          </div>
                          {revealError && (
                            <p className="text-xs text-red-600 dark:text-red-400">{revealError}</p>
                          )}
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setRevealingId(game.id);
                            if (saved) {
                              setRevealMoveIdx(MOVE_VALUES.indexOf(saved.move));
                              setRevealSecret(saved.secret);
                            }
                          }}
                          className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
                        >
                          Reveal Move
                        </button>
                      )}
                    </div>
                  )}

                  {/* WaitingForReveals — I revealed, waiting for them */}
                  {game.phase === 1 && iRevealed && !theyRevealed && (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-zinc-500">
                        You played {getMoveLabel(isP1 ? game.move1 : game.move2)}. Waiting for opponent to reveal…
                      </span>
                      {timeoutReached && (
                        <button
                          onClick={() => claimTimeout(game.id)}
                          className="text-xs font-medium text-emerald-600 hover:text-emerald-700 transition-colors"
                        >
                          Claim Timeout Win
                        </button>
                      )}
                    </div>
                  )}

                  {/* Finished */}
                  {game.phase === 2 && result && (
                    <div
                      className={`rounded-lg px-3 py-2 text-sm font-semibold text-center ${
                        result.startsWith("Win")
                          ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400"
                          : result.startsWith("Lose")
                          ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
                          : "bg-zinc-100 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300"
                      }`}
                    >
                      {result}
                      {game.move1 !== 0 && game.move2 !== 0 && (
                        <span className="font-normal text-xs ml-2">
                          ({getMoveLabel(isP1 ? game.move1 : game.move2)} vs{" "}
                          {getMoveLabel(isP1 ? game.move2 : game.move1)})
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Open Lobby */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Open Games</h2>
          {isLoading && <span className="text-xs text-zinc-400">Loading…</span>}
        </div>

        {loadError ? (
          <p className="text-sm text-red-600 dark:text-red-400">{loadError}</p>
        ) : openGames.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No open games. Create one above to challenge someone.
          </p>
        ) : (
          <div className="space-y-4">
            {openGames.map((game) => (
              <div
                key={game.id}
                className="rounded-lg bg-zinc-50 dark:bg-zinc-800 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    Game #{game.id}
                  </span>
                  <span className="text-xs text-zinc-500">
                    {ethers.utils.formatEther(game.stake)} ETH
                  </span>
                </div>
                <p className="text-xs text-zinc-500">
                  Created by {shortAddr(game.player1)}
                </p>

                {joiningId === game.id ? (
                  <div className="space-y-2">
                    <MoveSelector selected={joinMoveIdx} onSelect={setJoinMoveIdx} />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={joinSecret}
                        onChange={(e) => setJoinSecret(e.target.value)}
                        placeholder="Secret word"
                        className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
                      />
                      <button
                        onClick={() => joinGame(game.id, game.stake)}
                        disabled={isJoining || joinMoveIdx === null || !joinSecret}
                        className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {isJoining ? "Joining…" : "Join"}
                      </button>
                      <button
                        onClick={() => {
                          setJoiningId(null);
                          setJoinMoveIdx(null);
                          setJoinSecret("");
                        }}
                        className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                    {joinError && (
                      <p className="text-xs text-red-600 dark:text-red-400">{joinError}</p>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setJoiningId(game.id);
                      setJoinMoveIdx(null);
                      setJoinSecret("");
                    }}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
                  >
                    Join ({ethers.utils.formatEther(game.stake)} ETH)
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
