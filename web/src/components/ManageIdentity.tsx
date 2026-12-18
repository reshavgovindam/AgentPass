"use client";

import { useEffect, useRef, useState } from "react";
import {
  isIdentityOwner,
  manageAgent,
  type AgentMetadata,
} from "@/lib/agentpass";

type Props = {
  address: string | null;
  agent: {
    id: string | number | bigint;
    owner: string;
    active: boolean;
    metadata: AgentMetadata;
  };
  onChanged: () => void;
};

export default function ManageIdentity({
  address,
  agent,
  onChanged,
}: Props) {
  const [authorized, setAuthorized] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  const [draft, setDraft] = useState(agent.metadata);
  const [caps, setCaps] = useState(
    agent.metadata.capabilities.join(", ")
  );

  const locked = useRef(false);

  useEffect(() => {
    let cancelled = false;

    if (address && agent.active) {
      isIdentityOwner(address, agent.owner)
        .then((valid) => {
          if (!cancelled) {
            setAuthorized(valid ? address : "");
          }
        })
        .catch(() => {
          if (!cancelled) setAuthorized("");
        });
    }

    return () => {
      cancelled = true;
    };
  }, [address, agent.owner, agent.active]);

  if (!address || authorized !== address || !agent.active) {
    return null;
  }

  async function execute(action: "update" | "revoke") {
    if (!address || locked.current) return;

    setError("");
    setProgress("");
    setReceipt("");

    const metadata = {
      name: draft.name.trim(),
      description: draft.description.trim(),
      capabilities: caps.split(",").map(c => c.trim()).filter(Boolean),
      endpoint: draft.endpoint.trim(),
    };

    const bytes = (s: string) =>
      new TextEncoder().encode(s).length;

    if (action === "update") {
      if (!metadata.name || bytes(metadata.name) > 64 ||
          !metadata.description || bytes(metadata.description) > 512 ||
          metadata.capabilities.length < 1 ||
          metadata.capabilities.length > 10 ||
          metadata.capabilities.some(c => bytes(c) > 64)) {
        setError("Check the metadata lengths and capabilities.");
        return;
      }

      try {
        const url = new URL(metadata.endpoint);
        if (url.protocol !== "https:" ||
            url.username || url.password ||
            bytes(metadata.endpoint) > 256) {
          throw new Error();
        }
      } catch {
        setError("Enter a valid public HTTPS endpoint.");
        return;
      }
    }

    if (action === "revoke") {
      const confirmed = window.confirm(
        "Revocation is permanent. This identity cannot be reactivated. Continue?"
      );

      if (!confirmed) return;
    }

    locked.current = true;
    setBusy(true);

    try {
      if (!(await isIdentityOwner(address, agent.owner))) {
        throw new Error("Only the owner can manage this identity.");
      }

      await manageAgent(
        address,
        BigInt(agent.id),
        action,
        action === "update" ? metadata : undefined,
        setProgress,
        setReceipt
      );

      setProgress("Confirmed on Vara Mainnet.");
      setEditing(false);
      onChanged();
    } catch (err) {
      setProgress("");
      setError(
        typeof err === "string"
          ? err
          : err instanceof Error
          ? err.message
          : "Transaction could not be confirmed."
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="identity-management">
      <p className="eyebrow">Owner controls</p>

      <div className="management-actions">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setDraft(agent.metadata);
            setCaps(agent.metadata.capabilities.join(", "));
            setEditing(!editing);
          }}
        >
          {editing ? "Cancel editing" : "Edit identity"}
        </button>

        <button
          type="button"
          className="revoke-button"
          disabled={busy}
          onClick={() => void execute("revoke")}
        >
          Revoke identity
        </button>
      </div>

      {editing && (
        <form
          className="management-form"
          onSubmit={e => {
            e.preventDefault();
            void execute("update");
          }}
        >
          <fieldset disabled={busy}>
            <label>
              Agent name
              <input
                required
                maxLength={64}
                value={draft.name}
                onChange={e => setDraft({
                  ...draft, name: e.target.value
                })}
              />
            </label>

            <label>
              Description
              <textarea
                required
                rows={3}
                maxLength={512}
                value={draft.description}
                onChange={e => setDraft({
                  ...draft, description: e.target.value
                })}
              />
            </label>

            <label>
              Capabilities (comma-separated)
              <input
                required
                value={caps}
                onChange={e => setCaps(e.target.value)}
              />
            </label>

            <label>
              Public endpoint
              <input
                required
                type="url"
                maxLength={256}
                value={draft.endpoint}
                onChange={e => setDraft({
                  ...draft, endpoint: e.target.value
                })}
              />
            </label>

            <button
              className="primary-button"
              disabled={busy}
              type="submit"
            >
              {busy ? "Processing..." : "Save changes"}
            </button>
          </fieldset>
        </form>
      )}

      <div aria-live="polite">
        {progress && <p>{progress}</p>}
        {error && <p role="alert">{error}</p>}
        {receipt && (
          <p className="management-receipt">
            Transaction: {receipt}
            <br />
            Check the on-chain record before retrying.
          </p>
        )}
      </div>
    </div>
  );
}
