import { KoiosProvider, MeshWallet, resolvePaymentKeyHash } from "@meshsdk/core";
import { VestingContract } from "./vesting.js";

// Preprod demo for the vesting contract.
//   new-wallet            create a throwaway wallet and print its address
//   lock [minutes]        lock 5 ADA for yourself, released in N minutes (default 3)
//   claim <txHash>        claim after the release time
//   cancel <txHash>       cancel before the release time
// Needs MNEMONIC in .env.preprod. Uses the free public Koios API: no account or key.

const [cmd, arg] = process.argv.slice(2);

if (cmd === "new-wallet") {
  const words = MeshWallet.brew() as string[];
  console.log("Put this line in off-chain/.env.preprod (never commit it):\n");
  console.log(`MNEMONIC="${words.join(" ")}"`);
  const w = new MeshWallet({ networkId: 0, key: { type: "mnemonic", words } });
  console.log("\nFund this address with test ADA:\n" + (await w.getChangeAddress()));
  process.exit(0);
}

const mnemonic = process.env.MNEMONIC;
if (!mnemonic) {
  throw new Error("Set MNEMONIC in .env.preprod (run `new-wallet` to create one)");
}

const provider = new KoiosProvider("preprod");
const wallet = new MeshWallet({
  networkId: 0,
  fetcher: provider,
  submitter: provider,
  key: { type: "mnemonic", words: mnemonic.split(" ") },
});
await wallet.init?.();
const address = await wallet.getChangeAddress();
const keyHash = resolvePaymentKeyHash(address);
const vesting = new VestingContract({ provider, network: "preprod", wallet });

async function send(label: string, built: { txHash: string; sign(): Promise<unknown>; submit(): Promise<unknown>; awaitInclusion(): Promise<unknown> }) {
  await built.sign();
  await built.submit();
  console.log(`${label} submitted: ${built.txHash}`);
  await built.awaitInclusion();
  console.log(`${label} confirmed. https://preprod.cardanoscan.io/transaction/${built.txHash}`);
  return built.txHash;
}

if (cmd === "lock") {
  const minutes = Number(arg ?? 3);
  const releaseTime = Date.now() + minutes * 60_000;
  const hash = await send(
    "Lock",
    await vesting.lock({ owner: keyHash, beneficiary: keyHash, releaseTime }, { lovelace: 5_000_000n }),
  );
  console.log(`Locked 5 ADA at ${vesting.scriptAddress}`);
  console.log(`Releases at ${new Date(releaseTime).toISOString()}`);
  console.log(`Next: claim ${hash}   (after release)  or  cancel ${hash}   (before release)`);
} else if (cmd === "claim" || cmd === "cancel") {
  if (!arg) throw new Error(`Usage: ${cmd} <txHash>`);
  const utxo = await vesting.getVestingUtxo(arg);
  if (!utxo) throw new Error("No vesting UTxO found in that transaction (not confirmed yet?)");
  await send(cmd === "claim" ? "Claim" : "Cancel", cmd === "claim" ? await vesting.claim(utxo) : await vesting.cancel(utxo));
} else {
  console.log("Usage: new-wallet | lock [minutes] | claim <txHash> | cancel <txHash>");
}
