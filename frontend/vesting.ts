import {
  applyParamsToScript,
  BuiltTx,
  deserializeDatum,
  guard,
  IFetcher,
  ISubmitter,
  mConStr0,
  mConStr1,
  NetworkInput,
  output,
  spend,
  TxBuilder,
  TxWallet,
  UTxO,
  validity,
} from "@meshsdk/core";

import {
  Blueprint,
  bundledBlueprint,
  findValidator,
  LANGUAGE_VERSION,
} from "./contract.js";

// Off-chain bindings for the vesting validator: lock funds for a beneficiary
// until a release time, let the beneficiary claim them after it, and let the
// owner cancel before it. Same structure as GiftCardContract.

export type VestingProvider = IFetcher & ISubmitter;

export type VestingContractInput = {
  provider: VestingProvider;
  network: NetworkInput;
  /** The wallet that pays, gets the change, and signs. */
  wallet: TxWallet;
};

/** What the on-chain datum holds, in the same field order as `VestingDatum`. */
export type VestingInfo = {
  /** Payment key hash (hex) of the owner, who can cancel before release. */
  owner: string;
  /** Payment key hash (hex) of the beneficiary, who can claim after release. */
  beneficiary: string;
  /** Release time as POSIX milliseconds. */
  releaseTime: number;
};

/** The lovelace and assets to lock, e.g. `{ lovelace: 5_000_000n }`. */
export type VestingValue = { lovelace?: bigint } & Record<string, bigint>;

export class VestingContract {
  private readonly provider: VestingProvider;
  private readonly wallet: TxWallet;
  private readonly builder: TxBuilder;
  private readonly script: string;

  constructor(input: VestingContractInput) {
    this.provider = input.provider;
    this.wallet = input.wallet;
    this.builder = new TxBuilder({
      network: input.network,
      provider: input.provider,
    });
    if (bundledBlueprint === null) {
      throw new Error(
        "No blueprint was bundled into this build. Run the on-chain `just build`, " +
          "then the frontend `just build`.",
      );
    }
    this.script = applyParamsToScript(
      findValidator(bundledBlueprint as Blueprint, "vesting.spend"),
      [],
    );
  }

  /** The script address funds are locked at. Pure: safe to call from a frontend. */
  get scriptAddress(): string {
    return this.builder.scriptAddress({
      code: this.script,
      version: LANGUAGE_VERSION,
    });
  }

  /** Lock `value` for `info.beneficiary` until `info.releaseTime`. Returns the UNSIGNED tx. */
  lock = async (info: VestingInfo, value: VestingValue): Promise<BuiltTx> => {
    return this.builder.build(
      [
        output({
          address: this.scriptAddress,
          value,
          // VestingDatum is a record, so on-chain it is constructor 0 with
          // the fields in order: owner, beneficiary, release_time.
          datum: {
            type: "inline",
            data: mConStr0([info.owner, info.beneficiary, info.releaseTime]),
          },
          label: "vesting",
        }),
      ],
      { payer: this.wallet },
    );
  };

  /**
   * Beneficiary claims after the release time. The validity range starts at
   * the release time and the beneficiary key is a required signer.
   */
  claim = async (vestingUtxo: UTxO): Promise<BuiltTx> => {
    const info = this.readDatum(vestingUtxo);
    if (Date.now() <= info.releaseTime + 60_000) {
      throw new Error(
        "Too early to claim: wait until more than 60 seconds after release.",
      );
    }
    return this.builder.build(
      [
        spend.plutus({
          utxo: vestingUtxo,
          script: { code: this.script, version: LANGUAGE_VERSION },
          redeemer: { data: mConStr0([]) }, // Claim
          label: "vesting",
        }),
        guard.pubKey({ keyHash: info.beneficiary }),
        validity({ from: Math.ceil(info.releaseTime / 1000) * 1000 }),
      ],
      { payer: this.wallet },
    );
  };

  /**
   * Owner cancels before the release time. The validity range ends before the
   * release time and the owner key is a required signer.
   */
  cancel = async (vestingUtxo: UTxO): Promise<BuiltTx> => {
    const info = this.readDatum(vestingUtxo);
    if (Date.now() >= info.releaseTime) {
      throw new Error("Too late to cancel: the release time has passed.");
    }
    return this.builder.build(
      [
        spend.plutus({
          utxo: vestingUtxo,
          script: { code: this.script, version: LANGUAGE_VERSION },
          redeemer: { data: mConStr1([]) }, // Cancel
          label: "vesting",
        }),
        guard.pubKey({ keyHash: info.owner }),
        // Keep the upper bound close to now: a far-future bound can fall
        // beyond what a node can convert to a slot for script transactions.
        validity({
          until: Math.min(info.releaseTime - 1, Date.now() + 10 * 60_000),
        }),
      ],
      { payer: this.wallet },
    );
  };

  /** Find the vesting UTxO created by a `lock` transaction (the one with an inline datum). */
  getVestingUtxo = async (txHash: string): Promise<UTxO | undefined> => {
    const utxos = await this.provider.fetchUTxOs(txHash);
    return utxos.find(
      (u) => u.output.address === this.scriptAddress && !!u.output.plutusData,
    );
  };

  /** Decode owner, beneficiary and release time from a vesting UTxO's inline datum. */
  readDatum = (vestingUtxo: UTxO): VestingInfo => {
    const d = deserializeDatum<{
      fields: [{ bytes: string }, { bytes: string }, { int: number | bigint }];
    }>(vestingUtxo.output.plutusData!);
    return {
      owner: d.fields[0].bytes,
      beneficiary: d.fields[1].bytes,
      releaseTime: Number(d.fields[2].int),
    };
  };
}
