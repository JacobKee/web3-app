import { ethers } from "ethers";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

async function main() {
  const provider = new ethers.providers.JsonRpcProvider("http://127.0.0.1:8545");
  const signer = provider.getSigner();

  const artifactPath = join(
    __dirname,
    "../artifacts/contracts/SimpleStorage.sol/SimpleStorage.json"
  );
  const artifact = JSON.parse(readFileSync(artifactPath, "utf8"));

  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, signer);
  const contract = await factory.deploy("Hello from SimpleStorage!");
  await contract.deployed();

  console.log("SimpleStorage deployed to:", contract.address);
  console.log(
    "\nAdd this to your .env.local:\nNEXT_PUBLIC_CONTRACT_ADDRESS=" + contract.address
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
