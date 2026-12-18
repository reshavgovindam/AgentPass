"use client";

import { useState, useRef, type FormEvent } from "react";
import { registerAgent } from "@/lib/agentpass";

export default function RegisterAgent({
  address,
  onRegistered,
}: {
  address: string | null;
  onRegistered: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [capabilities, setCapabilities] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  const [passport, setPassport] = useState("");
  const [consent, setConsent] = useState(false);
  const locked = useRef(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!address || busy || locked.current || !consent) return;

    setError("");
    setReceipt("");
    setPassport("");

    const metadata = {
      name: name.trim(),
      description: description.trim(),
      capabilities: capabilities
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
      endpoint: endpoint.trim(),
    };

    const bytes = (value: string) =>
      new TextEncoder().encode(value).length;

    if (!metadata.name || bytes(metadata.name) > 64) {
      setError("Name must contain 1 to 64 UTF-8 bytes.");
      return;
    }

    if (!metadata.description || bytes(metadata.description) > 512) {
      setError("Description must contain 1 to 512 UTF-8 bytes.");
      return;
    }

    if (
      metadata.capabilities.length < 1 ||
      metadata.capabilities.length > 10 ||
      metadata.capabilities.some((c) => bytes(c) > 64)
    ) {
      setError("Enter 1 to 10 valid capabilities.");
      return;
    }

    try {
      const url = new URL(metadata.endpoint);

      if (
        url.protocol !== "https:" ||
        bytes(metadata.endpoint) > 256 ||
        url.username ||
        url.password
      ) {
        throw new Error();
      }
    } catch {
      setError("Enter a valid public HTTPS endpoint.");
      return;
    }

    locked.current = true;
    setBusy(true);

    try {
      const result = await registerAgent(address, metadata, setProgress, setReceipt);

      setReceipt(result.txHash);

      const response = result.response;

      if (!result.finalized) {
        throw new Error("Transaction finalization not confirmed.");
      }

      if (!response || typeof response !== "object") {
        throw new Error("Unexpected program response.");
      }

      const failure = response.err ?? response.Err;

      if (failure !== undefined) {
        throw new Error(
          `Registration rejected: ${JSON.stringify(failure)}`
        );
      }

      const identity = response.ok ?? response.Ok;

      if (!identity || identity.id == null) {
        throw new Error("Passport ID could not be confirmed.");
      }

      setPassport(String(identity.id).padStart(6, "0"));
      setConsent(false);
      onRegistered();

    } catch (err) {
      setError(
        (err instanceof Error ? err.message : "Registration failed.") +
        " Check the registry before retrying."
      );
    } finally {
      locked.current = false;
      setBusy(false);
      setProgress("");
    }
  }

  return (
    <section id="register" className="registration">
      <p className="eyebrow">Identity issuance / 003</p>

      <div className="registration-layout">
        <div>
          <h2>Create an<br /><em>identity.</em></h2>

          <p className="registration-intro">
            Give your autonomous agent an independently
            verifiable on-chain identity.
          </p>

          <p className="eyebrow">
            Non-transferable / Vara Mainnet
          </p>
        </div>

        <form onSubmit={submit} className="registration-form">
          <fieldset disabled={busy}>
            <label>
              Agent name
              <input
                required
                maxLength={64}
                placeholder="Name your agent"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label>
              Description
              <textarea
                required
                maxLength={512}
                rows={3}
                placeholder="What does your agent do?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <label>
              Capabilities
              <input
                required
                placeholder="Research, analytics, automation"
                value={capabilities}
                onChange={(e) => setCapabilities(e.target.value)}
              />
              <small>Separate capabilities with commas.</small>
            </label>

            <label>
              Public endpoint
              <input
                required
                type="url"
                maxLength={256}
                placeholder="https://..."
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
              />
            </label>

            <div className="registration-owner">
              <p className="eyebrow">Identity owner</p>
              <p>{address || "Connect your wallet to continue."}</p>
            </div>

            <label className="registration-consent">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>
                I understand that metadata is public and
                registration requires a real mainnet transaction
                with network fees.
              </span>
            </label>

            <button
              type="submit"
              className="primary-button"
              disabled={!address || busy || !consent}
            >
              {busy ? (progress || "Processing transaction...") : "Register identity"}
              <span>↗</span>
            </button>
          </fieldset>

          {error && (
            <p role="alert" className="registration-error">{error}</p>
          )}

          {passport && (
            <div className="registration-success">
              <p className="eyebrow">Identity issued</p>
              <h3>AP-{passport}</h3>
              <p>Registration confirmed on Vara Mainnet.</p>
              <a href="#registry">View registry ↗</a>
            </div>
          )}

          {receipt && (
            <div className="registration-owner">
              <p className="eyebrow">Transaction hash</p>
              <p>{receipt}</p>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
