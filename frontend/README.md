# Cardano Vesting web app

The web app bundles the shared blueprint/plutus.json at build time. Run `just build-on-chain` from the root before building the frontend. Without a blueprint the interface builds but transaction actions are unavailable. Select Preprod in your wallet. This demo always uses public Preprod Koios.

Use Node 24 or 25. In frontend run

```
npm ci
npm run build
npm run preview
```

Open the localhost URL in a desktop browser with a CIP-30 extension. Select Cardano Preprod in the wallet first. Never enter seed words into the app. Use only test funds and keep extra test ADA for fees and collateral.

1. Connect and choose Use my address. Lock 5 tADA for 5 minutes. Review the script output, fees and beneficiary before signing.
2. Open the transaction link and refresh after confirmation. The list uses Koios and the current change address payment key. Other keys in the wallet are not scanned.
3. Wait for the release and the 60-second buffer. Claim and refresh after confirmation.
4. Create a separate 1-hour lock. Cancel it well before release. Confirm both spends in the explorer.

Check the explorer before retrying any submission. Wallet network ID 0 covers multiple test networks. The provider targets Preprod only. This is an unaudited demo.

## Hosting

Run through Vite dev or preview locally. The app needs the same-origin /koios/ routes defined in vite.config.js to reach Preprod. For deployment configure an equivalent HTTPS reverse proxy with the endpoint allowlist and header removal. Hosting dist alone will not provide these routes.
