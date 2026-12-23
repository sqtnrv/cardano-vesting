# Cardano Vesting

A personal Preprod project built with Aiken v1.1.24, MeshJS 2.0.1 and React. The owner can cancel before release. From release onward the beneficiary can claim. Test funds only. Unaudited.

![Cardano Vesting dashboard with a lock form and two completed Preprod examples](docs/dashboard.jpg)

## Choose a starting point

- **Review the design.** The [protocol index](spec/README.md) separates the vesting rules from the original GiftCard example.
- **Walk through the interface.** The [wallet guide](frontend/README.md) covers the dashboard. The transaction links below let you inspect previous examples without connecting a wallet.
- **Run a local network.** The [devnet guide](devnet/README.md) covers the optional Yaci setup for integration tests.

For documentation changes, run `python3 scripts/check_docs.py` from the repository root. This checks local links and transaction URL formatting offline. It cannot confirm transaction outcomes.

## Vesting dashboard

Use Node 24 or 25 and just. Run these commands from the repository root.

```sh
just build
just test-on-chain
just test-off-chain
just test-frontend
cd frontend
npm run preview
```

Open the local URL with a CIP-30 wallet set to Preprod. See [wallet walkthrough](frontend/README.md) and [contract rules](spec/vesting.md). The frontend uses the shared blueprint and public Preprod Koios. Keep seed phrases out of the browser app and Git.

The original GiftCard example and Yaci integration are separate from the vesting demo. The full just test target includes Yaci, which may fail on Intel Macs.

## Preprod tests with Lace

Both tests used the same wallet for owner and beneficiary. Each locked 5 tADA.

- [Lock for claim](https://preprod.cardanoscan.io/transaction/0b36f9040eeae83d412904d542651056d14481f291bbc99525bb116e0b5b3fab)
- [Claim after release](https://preprod.cardanoscan.io/transaction/a00c335dacbe078c9c165b81a8239b91e69cf26db6c49ed83ff4271748252a00)
- [Lock for cancellation](https://preprod.cardanoscan.io/transaction/1984e612316e901f824847ae61a1a3430ab1a969dae4244551fdb73d898a0ac0)
- [Cancel before release](https://preprod.cardanoscan.io/transaction/a3d96258f8515cdbe948e19fb0a3766f1129377f8196a80ba2f8a8a89ec06c53)

## Earlier Preprod CLI transactions

| Action | Transaction |
| ------ | ----------- |
| Lock   | [b321f6c3…d696bc](https://preprod.cardanoscan.io/transaction/b321f6c35656b6e3e224cff31c06772482f143addaa726f700980a1fb8d696bc) |
| Claim (after release) | [ff4ecdc1…74549d](https://preprod.cardanoscan.io/transaction/ff4ecdc1f70610d6ffa2ce187d0dd6b334562c0bee607c5b86ee49bc9a74549d) |
| Lock (second)  | [45d12bb4…bf9900](https://preprod.cardanoscan.io/transaction/45d12bb406f14be44a952ff7b4abb0c7be317da543f08acad6ad70b56dbf9900) |
| Cancel (before release) | [d89e1aad…88197e](https://preprod.cardanoscan.io/transaction/d89e1aad6a5c63033a394f67c9498f76018a82e9e0b5a998558b90f8ed88197e) |

Script address (preprod): `addr_test1wzjjw5gm90wgrplh2rrws2cczzkv3gc7mg7rqtctpnqpgrqryfuqx`
