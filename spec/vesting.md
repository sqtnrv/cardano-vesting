# Vesting on Cardano Preprod

A depositor funds one script output with ADA and optionally native assets. The unparameterized vesting spending validator reads a constructor 0 inline datum containing the owner's payment key hash, the beneficiary's payment key hash and the release time in POSIX milliseconds, in that order. The web form accepts test ADA only.

- Lock creates the output without minting. Verify both hashes and the timestamp before signing. Creating a script output does not execute the validator.
- Claim spends the output with constructor 0 and no fields. The beneficiary must sign and the entire validity interval must start at or after release.
- Cancel spends it with constructor 1 and no fields. The owner must sign and the interval must end before release.

Only one spend can succeed. Neither action requires minting or a continuing script output. The validator enforces the signer and time conditions, not a particular payout address. The app leaves remaining value to wallet change after fees. Check final outputs and collateral in the wallet.

The clients wait more than 60 seconds after release to tolerate node lag and round the claim lower bound up to the next whole second when needed. This delay is off-chain only. Cancel closes at release and the upper bound is limited to ten minutes from now. Submit early enough for confirmation.
