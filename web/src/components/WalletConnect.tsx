"use client";

import { useState } from "react";
import { getAgentPass } from "@/lib/agentpass";

type WalletAccount = {
  address: string;
  meta: {
    name?: string;
    source: string;
  };
};

export default function WalletConnect({
  onAccountChange,
}: {
  onAccountChange: (address: string | null) => void;
}) {
  const [accounts, setAccounts] = useState<WalletAccount[]>([]);
  const [account, setAccount] = useState<WalletAccount | null>(null);
  const [balance, setBalance] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function connect() {
    setLoading(true);
    setError("");
    setOpen(true);

    try {
      const { web3Enable, web3Accounts } = await import(
        "@polkadot/extension-dapp"
      );

      const extensions = await web3Enable("AgentPass");

      if (extensions.length === 0) {
        throw new Error(
          "No authorized wallet found. Install or unlock SubWallet and approve access."
        );
      }

      const available = await web3Accounts();

      if (available.length === 0) {
        throw new Error("No wallet accounts found.");
      }

      setAccounts(available);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Wallet connection failed."
      );
    } finally {
      setLoading(false);
    }
  }

  async function selectAccount(selected: WalletAccount) {
    setAccount(selected);
    onAccountChange(selected.address);
    setBalance("Loading...");
    setError("");

    try {
      const { api } = await getAgentPass();
      const result = await api.query.system.account(selected.address);

      const data = result as unknown as {
        data: {
          free: { toString(): string };
        };
      };

      const decimals = api.registry.chainDecimals[0] ?? 12;
      const amount = Number(data.data.free.toString()) / 10 ** decimals;

      setBalance(`${amount.toFixed(4)} VARA`);
    } catch {
      setBalance("Unavailable");
    }
  }

  function disconnect() {
    setAccount(null);
    onAccountChange(null);
    setAccounts([]);
    setBalance("");
    setError("");
    setOpen(false);
  }

  return (
    <div className="wallet-container">
      <button
        className="wallet-button"
        onClick={() => {
          if (account) setOpen(!open);
          else void connect();
        }}
      >
        {account
          ? `${account.address.slice(0, 6)}...${account.address.slice(-4)}`
          : loading
          ? "Connecting..."
          : "Connect wallet"}
        <span> ↗</span>
      </button>

      {open && (
        <div className="wallet-panel">
          <div className="wallet-heading">
            <p className="eyebrow">Wallet / Vara Mainnet</p>
            <button
              aria-label="Close wallet panel"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </div>

          {error && <p role="alert" className="wallet-error">{error}</p>}

          {loading && <p>Waiting for wallet authorization...</p>}

          {account ? (
            <>
              <h3>{account.meta.name || "Connected account"}</h3>
              <p className="wallet-address">{account.address}</p>
              <p className="wallet-balance">{balance}</p>
              <small>Free balance</small>

              <button
                className="wallet-option"
                onClick={disconnect}
              >
                Disconnect
              </button>
            </>
          ) : (
            accounts.map((item) => (
              <button
                className="wallet-option"
                key={`${item.meta.source}-${item.address}`}
                onClick={() => void selectAccount(item)}
              >
                <strong>{item.meta.name || "Wallet account"}</strong>
                <small>
                  {item.address.slice(0, 12)}...
                  {item.address.slice(-6)}
                </small>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
