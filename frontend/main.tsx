import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Buffer } from "buffer";
import {
  Wallet,
  Layers,
  LockKeyhole,
  RefreshCw,
  ArrowUpRight,
  X,
  Hourglass,
  Clock3,
} from "lucide-react";
import type { Row, connect } from "./chain";
import "./style.css";
Object.assign(globalThis, { Buffer });
type Session = Awaited<ReturnType<typeof connect>>;
const short = (s: string) => s.slice(0, 10) + "…" + s.slice(-6);
const explorer = "https://preprod.cardanoscan.io/transaction/";
function date(ms: number) {
  let d = new Date(ms);
  return new Date(ms - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
function App() {
  const [session, set] = useState<Session>(),
    [rows, show] = useState<Row[]>([]),
    [now, tick] = useState(Date.now()),
    [amount, A] = useState("5"),
    [target, T] = useState(""),
    [release, R] = useState(() => date(Date.now() + 3600000)),
    [options, O] = useState<{ id: string; name: string }[]>(),
    [error, E] = useState(""),
    [busy, B] = useState(""),
    [hash, H] = useState(""),
    [loaded, L] = useState(false);
  useEffect(() => {
    const i = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);
  async function run(label: string, fn: () => Promise<void>) {
    B(label);
    E("");
    try {
      await fn();
    } catch (e: any) {
      E(
        e?.info ||
          e?.message ||
          "Request failed. Check your wallet and network.",
      );
    } finally {
      B("");
    }
  }
  async function refresh(s: Session) {
    L(false);
    show(await s.list());
    L(true);
  }
  function choose() {
    run("Looking for wallets…", async () =>
      O((await import("./chain")).wallets()),
    );
  }
  function submit(label: string, fn: () => Promise<string>) {
    run("Review the transaction in your wallet…", async () => {
      if (
        !confirm(
          label +
            "\nCheck the outputs and fees in your Preprod wallet before signing.",
        )
      )
        return;
      H("");
      H(await fn());
      L(false);
      show([]);
    });
  }
  return (
    <>
      <header>
        <nav>
          <strong>
            <Layers size={28} />
            Cardano Vesting
          </strong>
          <span className="badge">Preprod</span>
          <button
            disabled={!!busy}
            onClick={() => (session ? O([]) : choose())}
          >
            <Wallet />
            {session ? short(session.address) : "Connect wallet"}
          </button>
        </nav>
      </header>
      <main>
        <section className="hero">
          <div> CARDANO &nbsp; / &nbsp; TESTNET</div>
          <h1>Vesting dashboard</h1>Lock test ADA for a beneficiary to claim
          after release.
        </section>
        {busy && <aside role="status">{busy}</aside>}
        {error && <aside role="alert">{error}</aside>}
        {hash && (
          <aside>
            Submitted ·{" "}
            <a target="_blank" rel="noreferrer" href={explorer + hash}>
              View transaction ↗
            </a>{" "}
            · Refresh your locks after confirmation.
          </aside>
        )}
        <div className="grid">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!session) return choose();
              submit(
                "Lock " +
                  amount +
                  " tADA for " +
                  target +
                  " until " +
                  new Date(release).toLocaleString() +
                  "?",
                () =>
                  session.lock(
                    target.trim(),
                    amount,
                    new Date(release).getTime(),
                  ),
              );
            }}
          >
            <h2>
              <LockKeyhole />
              New lock
            </h2>
            <label>Amount</label>
            <div className="field">
              <input
                aria-label="Amount"
                required
                inputMode="decimal"
                value={amount}
                onChange={(e) => A(e.target.value)}
              />
              <b>tADA</b>
            </div>
            <label htmlFor="to">
              Beneficiary{" "}
              <button
                type="button"
                className="link"
                disabled={!!busy}
                onClick={() => (session ? T(session.address) : choose())}
              >
                Use my address
              </button>
            </label>
            <input
              id="to"
              required={!!session}
              value={target}
              onChange={(e) => T(e.target.value)}
              placeholder="addr_test1…"
            />
            <label htmlFor="time">Release date and time</label>
            <input
              id="time"
              required
              type="datetime-local"
              value={release}
              onChange={(e) => R(e.target.value)}
            />
            <div className="quick">
              {[5, 60, 1440, 10080].map((m, i) => (
                <button
                  type="button"
                  key={m}
                  onClick={() => R(date(Date.now() + m * 60000))}
                >
                  {["5 min", "1 hour", "1 day", "1 week"][i]}
                </button>
              ))}
            </div>
            <small>
              Local time · Claims open 60 seconds after release in this app.
            </small>
            <button className="full" disabled={!!busy}>
              {session ? "Review lock" : "Connect wallet to lock"}{" "}
              <ArrowUpRight />
            </button>
          </form>
          <article>
            <h2>
              <Clock3 />
              My locks{" "}
              {session && (
                <button
                  className="link"
                  disabled={!!busy}
                  onClick={() => run("Refreshing…", () => refresh(session))}
                >
                  <RefreshCw />
                  Refresh
                </button>
              )}
            </h2>
            {!rows.length ? (
              <div className="empty">
                <i>
                  <Hourglass size={39} />
                </i>
                <h3>
                  {!session
                    ? "Wallet disconnected"
                    : loaded
                      ? "No active locks"
                      : "Awaiting refresh"}
                </h3>
                <p>
                  {!session
                    ? "Connect a Preprod wallet to see locks you created or can claim."
                    : loaded
                      ? "No unspent locks for this payment key."
                      : "Refresh after confirmation to see updated locks."}
                </p>
              </div>
            ) : (
              rows.map((r) => {
                const id = r.utxo.input.txHash,
                  ms = r.releaseTime - now,
                  action = ms > 0 ? "cancel" : "claim",
                  allowed =
                    session &&
                    (ms > 0
                      ? r.owner === session.owner
                      : ms < -60000 && r.beneficiary === session.owner);
                return (
                  <section className="row" key={id + r.utxo.input.outputIndex}>
                    <b>{r.amount} tADA</b> ·{" "}
                    <a target="_blank" rel="noreferrer" href={explorer + id}>
                      {short(id)} ↗
                    </a>
                    <p>
                      {new Date(r.releaseTime).toLocaleString()}
                      <br />
                      {ms > 0
                        ? Math.ceil(ms / 1000) + "s until release"
                        : ms >= -60000
                          ? "Claim buffer · " +
                            Math.ceil((60000 + ms) / 1000) +
                            "s"
                          : "Released"}
                    </p>
                    <small>Beneficiary {short(r.beneficiary)}</small>
                    {allowed && (
                      <button
                        disabled={!!busy}
                        onClick={() =>
                          submit(
                            action +
                              " " +
                              r.amount +
                              " tADA from " +
                              short(id) +
                              "?",
                            () => session!.spend(r, action),
                          )
                        }
                      >
                        {action === "claim" ? "Claim" : "Cancel"}
                      </button>
                    )}
                  </section>
                );
              })
            )}
          </article>
        </div>
        <footer>
          Cardano Preprod · Test funds only · Never share your recovery phrase.
        </footer>
      </main>
      {options && (
        <div className="overlay">
          <article role="dialog">
            <h2>
              {session ? "Connected wallet" : "Connect wallet"}
              <button
                className="link"
                aria-label="Close"
                onClick={() => O(undefined)}
              >
                <X />
              </button>
            </h2>
            {session ? (
              <>
                <p>{session.address}</p>
                <button
                  onClick={() => {
                    set(undefined);
                    T("");
                    show([]);
                    H("");
                    O(undefined);
                    E("");
                    L(false);
                  }}
                >
                  Disconnect
                </button>
              </>
            ) : (
              <>
                <p>
                  Choose Preprod in your wallet first. Preview is a different
                  test network.
                </p>
                {!options.length && (
                  <p>
                    No wallet detected. Install a CIP-30 browser wallet such as
                    Eternl, then reload.
                  </p>
                )}
                {options.map((w) => (
                  <button
                    className="full"
                    key={w.id}
                    onClick={() => {
                      O(undefined);
                      run("Connecting…", async () => {
                        const s = await (await import("./chain")).connect(w.id);
                        set(s);
                        await refresh(s);
                      });
                    }}
                  >
                    {w.name}
                  </button>
                ))}
              </>
            )}
          </article>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
