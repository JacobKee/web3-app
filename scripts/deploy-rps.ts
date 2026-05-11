import { ethers } from "ethers";
import { readFileSync, existsSync, writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const RPC_URLS: Record<string, string> = {
  localhost: "http://127.0.0.1:8545",
  sepolia: process.env.SEPOLIA_RPC_URL ?? "",
  mainnet: process.env.MAINNET_RPC_URL ?? "",
};

async function main() {
  const network = process.env.DEPLOY_NETWORK ?? "localhost";
  const rpcUrl = RPC_URLS[network];
  if (!rpcUrl) throw new Error(`No RPC URL for network: ${network}`);

  const provider = new ethers.providers.JsonRpcProvider(rpcUrl);

  let signer: ethers.Signer;
  if (network === "localhost") {
    signer = provider.getSigner(7);
  } else {
    const privateKey = process.env.DEPLOYER_PRIVATE_KEY;
    if (!privateKey) throw new Error("DEPLOYER_PRIVATE_KEY not set in .env.local");
    signer = new ethers.Wallet(privateKey, provider);
  }

  const artifactPath = join(
    __dirname,
    "../artifacts/contracts/RockPaperScissors.sol/RockPaperScissors.json"
  );
  const artifact = JSON.parse(readFileSync(artifactPath, "utf8"));

  console.log(`Deploying RockPaperScissors to ${network}...`);
  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, signer);
  const contract = await factory.deploy();
  await contract.deployed();

  console.log("RockPaperScissors deployed to:", contract.address);

  const envPath = join(__dirname, "../.env.local");
  if (existsSync(envPath)) {
    const env = readFileSync(envPath, "utf8");
    writeFileSync(envPath, env.replace(/NEXT_PUBLIC_RPS_ADDRESS=.*/, `NEXT_PUBLIC_RPS_ADDRESS=${contract.address}`));
    console.log(".env.local updated with NEXT_PUBLIC_RPS_ADDRESS");
  } else {
    console.log("\nAdd this to your .env.local:\nNEXT_PUBLIC_RPS_ADDRESS=" + contract.address);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
