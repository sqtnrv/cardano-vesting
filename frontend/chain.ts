import {
  BrowserWallet,
  KoiosProvider,
  resolvePaymentKeyHash,
  UTxO,
  BuiltTx,
} from "@meshsdk/core";
import { VestingContract } from "./vesting";
export const wallets = () => BrowserWallet.getInstalledWallets();
export type Row = {
  utxo: UTxO;
  amount: string;
  owner: string;
  beneficiary: string;
  releaseTime: number;
};
function key(address: string) {
  if (!address.startsWith("addr_test1"))
    throw Error("Use a Cardano testnet payment address.");
  const hash = resolvePaymentKeyHash(address);
  if (!/^[0-9a-f]{56}$/.test(hash)) throw Error("Use a payment key address.");
  return hash;
}
export async function connect(id: string) {
  const wallet = await BrowserWallet.enable(id);
  async function check() {
    if ((await wallet.getNetworkId()) !== 0)
      throw Error("Switch your wallet to Preprod and reconnect.");
    return wallet.getChangeAddress();
  }
  const address = await check(),
    owner = key(address);
  const provider = new KoiosProvider(window.location.origin + "/koios");
  const contract = new VestingContract({
    wallet,
    provider,
    network: "preprod",
  });
  if (
    contract.scriptAddress !==
    "addr_test1wzjjw5gm90wgrplh2rrws2cczzkv3gc7mg7rqtctpnqpgrqryfuqx"
  )
    throw Error("Unexpected script address");
  async function send(built: BuiltTx) {
    if ((await check()) !== address)
      throw Error("Account changed. Reconnect your wallet.");
    await built.sign();
    await built.submit();
    return built.txHash;
  }
  return {
    address,
    owner,
    async list(): Promise<Row[]> {
      const outputs = await provider.fetchAddressUTxOs(contract.scriptAddress);
      return outputs
        .flatMap((utxo) => {
          try {
            const info = contract.readDatum(utxo);
            if (
              ![info.owner, info.beneficiary].includes(owner) ||
              !Number.isSafeInteger(info.releaseTime)
            )
              return [];
            return [
              {
                ...info,
                utxo,
                amount: (
                  Number(
                    utxo.output.amount.find((a) => a.unit === "lovelace")
                      ?.quantity,
                  ) / 1e6
                ).toLocaleString("en", { maximumFractionDigits: 6 }),
              },
            ];
          } catch {
            return [];
          }
        })
        .sort((a, b) => a.releaseTime - b.releaseTime);
    },
    async lock(target: string, amount: string, releaseTime: number) {
      if (!/^\d{1,8}(\.\d{1,6})?$/.test(amount) || Number(amount) < 2)
        throw Error("Enter at least 2 tADA with up to six decimals.");
      if (!(releaseTime > Date.now() + 60000))
        throw Error("Allow over one minute before release.");
      return send(
        await contract.lock(
          { owner, beneficiary: key(target), releaseTime },
          { lovelace: BigInt(Math.round(Number(amount) * 1e6)) },
        ),
      );
    },
    async spend(row: Row, action: "claim" | "cancel") {
      if ((action === "claim" ? row.beneficiary : row.owner) !== owner)
        throw Error("Wrong account");
      return send(await contract[action](row.utxo));
    },
  };
}
