import { nodePolyfills } from "vite-plugin-node-polyfills";
import wasm from "vite-plugin-wasm";
// Only relay the Preprod endpoints used by this app.
const proxy = {
  "^/koios/(tip|epoch_params|address_info|tx_info|tx_cbor|ogmios|submittx)([?]|$)": {
    target: "https://preprod.koios.rest",
    changeOrigin: true,
    secure: true,
    rewrite: path => path.replace(/^\/koios\//, "/api/v1/"),
    configure(server) {
      server.on("proxyReq", req => {
        // Mesh 2.0.1 inserts Bearer undefined for custom URLs.
        for (const name of ["authorization", "cookie", "origin", "referer"]) req.removeHeader(name);
      });
    }
  }
};
export default {
  server: {proxy},
  preview: {proxy},
  plugins: [
    wasm(),
    nodePolyfills({
      include: [
        "crypto",
        "buffer",
        "stream",
        "events",
        "util",
        "process",
        "vm",
      ],
    }),
  ],
  build: { target: "esnext" },
  optimizeDeps: { exclude: ["@meshsdk/core"] },
};
