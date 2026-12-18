"use client";

import { useState, type FormEvent } from "react";
import { getAgentPass } from "@/lib/agentpass";

type Passport = {
  id: number | string;
  owner: string;
  active: boolean;
  metadata: {
    name: string;
    description: string;
  };
};

export default function VerifyAgent() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Passport | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function verify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setResult(null);
    setMessage("");
    setError("");

    const value = input.trim().replace(/^AP-/i, "");

    if (!/^\d{1,20}$/.test(value)) {
      setError("Enter a valid passport ID.");
      return;
    }

    const id = BigInt(value);

    if (id < BigInt(1) || id > BigInt("18446744073709551615")) {
      setError("Invalid passport ID.");
      return;
    }

    setLoading(true);

    try {
      const { service } = await getAgentPass();

      const passport = await service.queries
        .GetAgent<Passport | null>(id)
        .call();

      const active = await service.queries
        .VerifyAgent<boolean>(id)
        .call();

      if (!passport) {
        setMessage("No registered identity found.");
        return;
      }

      setResult(passport);

      setMessage(
        active && passport.active
          ? "Active on-chain identity"
          : "Identity is not active"
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Verification unavailable. Please retry."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="verify" className="verification">
      <p className="eyebrow">Public verification / 004</p>

      <div className="verification-layout">
        <div>
          <h2>Verify an <em>identity.</em></h2>
          <p>
            Check an agent's registration status directly
            on Vara Mainnet. No wallet required.
          </p>
        </div>

        <form onSubmit={verify}>
          <label htmlFor="passport-id">
            Passport ID
          </label>

          <div className="verification-input">
            <input
              id="passport-id"
              placeholder="AP-000001"
              value={input}
              disabled={loading}
              onChange={(e) => setInput(e.target.value)}
              required
            />

            <button
              className="primary-button"
              disabled={loading}
              type="submit"
            >
              {loading ? "Checking..." : "Verify"}
              <span>↗</span>
            </button>
          </div>

          <div aria-live="polite">
            {error && <p role="alert">{error}</p>}

            {message && (
              <div className="verification-result">
                <p className="eyebrow">{message}</p>

                {result && (
                  <>
                    <h3>{result.metadata.name}</h3>
                    <p>
                      AP-{String(result.id).padStart(6, "0")}
                    </p>
                    <p className="verification-owner">
                      Owner: {result.owner}
                    </p>
                    <p>{result.metadata.description}</p>
                  </>
                )}
              </div>
            )}
          </div>

          <small>
            Verification confirms registration status,
            not an agent's safety or trustworthiness.
          </small>
        </form>
      </div>
    </section>
  );
}
