import { expect, test, vi, afterEach } from "vitest";
import { TxBuilder, type UTxO } from "@meshsdk/core";
import { VestingContract, type VestingProvider } from "./index.js";
const address =
  "addr_test1wzjjw5gm90wgrplh2rrws2cczzkv3gc7mg7rqtctpnqpgrqryfuqx";
const owner = "ab".repeat(28),
  beneficiary = "cd".repeat(28);
const utxo = {
  input: { txHash: "11".repeat(32), outputIndex: 0 },
  output: {
    amount: [{ unit: "lovelace", quantity: "5000000" }],
    address,
    plutusData: "d8799f581c" + owner + "581c" + beneficiary + "1903e9ff",
  },
} as UTxO;
const provider = {
  fetchUTxOs: async () => [
    { output: { address: "elsewhere", plutusData: "00" } },
    utxo,
  ],
} as unknown as VestingProvider;
const contract = new VestingContract({
  provider,
  wallet: {} as never,
  network: "preprod",
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
test("reproduces preprod address", () =>
  expect(contract.scriptAddress).toBe(address));
test("reads an inline datum", () =>
  expect(contract.readDatum(utxo)).toEqual({
    owner,
    beneficiary,
    releaseTime: 1001,
  }));
test("ignores unrelated outputs", async () =>
  expect(await contract.getVestingUtxo("00".repeat(32))).toBe(utxo));
test.each([1000, 1001, 61001])("claim blocked at %i", async (time) => {
  vi.useFakeTimers().setSystemTime(time);
  await expect(contract.claim(utxo)).rejects.toThrow("Too early");
});
test("cancel blocked at release", async () => {
  vi.useFakeTimers().setSystemTime(1001);
  await expect(contract.cancel(utxo)).rejects.toThrow("Too late");
});
test.each(["claim", "cancel"] as const)(
  "%s requires the correct signer",
  async (action) => {
    vi.useFakeTimers().setSystemTime(action === "claim" ? 61002 : 900);
    const build = vi
      .spyOn(TxBuilder.prototype, "build")
      .mockResolvedValue({} as never);
    await contract[action](utxo);
    const parts = build.mock.calls[0][0];
    if (!Array.isArray(parts)) throw new Error("Expected transaction parts");
    const [, signer, bounds] = parts;
    expect(signer).toMatchObject({
      kind: "guard",
      credential: { value: action === "claim" ? beneficiary : owner },
    });
    expect(bounds).toEqual(
      action === "claim"
        ? { kind: "validity", from: 2000 }
        : { kind: "validity", until: 1000 },
    );
  },
);
