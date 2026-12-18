"use client";

import { useEffect, useState } from "react";
import AgentRegistry from "@/components/AgentRegistry";
import VerifyAgent from "@/components/VerifyAgent";
import WalletConnect from "@/components/WalletConnect";
import RegisterAgent from "@/components/RegisterAgent";
import { getTotalAgents, PROGRAM_ID } from "@/lib/agentpass";

export default function Home() {
  const [address, setAddress] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [total, setTotal] = useState<number | null>(null);
  const [status, setStatus] = useState("Connecting");

  useEffect(() => {
    let mounted = true;

    getTotalAgents()
      .then((count) => {
        if (mounted) {
          setTotal(count);
          setStatus("Connected");
        }
      })
      .catch(() => {
        if (mounted) setStatus("Unavailable");
      });

    return () => {
      mounted = false;
    };
  }, [revision]);

  return (
    <main className="site">
      <header className="navigation">
        <a href="/" className="wordmark">agentpass.</a>

        <nav>
          <a href="#registry">Registry</a>
          <a href="#verify">Verify</a>
          <a href="#register">Register</a>
          <a href="#about">About</a>
        </nav>

        <span className="network">
          <span className={status === "Connected" ? "dot online" : "dot"} />
          Vara Mainnet
        </span>
        <WalletConnect onAccountChange={setAddress} />
      </header>

      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">
            An open identity infrastructure
          </p>

          <h1>
            Intelligence<br />
            <em>with identity.</em>
          </h1>

          <p className="hero-description">
            A permanent digital identity for autonomous agents.
            Registered on-chain. Independently verifiable.
            Built for an increasingly autonomous world.
          </p>

          <a className="primary-button" href="#registry">
            Explore the registry <span>↗</span>
          </a>
        </div>

        <div className="hero-art">
          <svg viewBox="0 0 400 400" aria-hidden="true">
            <circle
              cx="200" cy="200" r="165"
              fill="none" stroke="currentColor"
              strokeWidth="0.5" strokeDasharray="2 8"
            />

            {Array.from({ length: 18 }, (_, i) => (
              <ellipse
                key={i}
                cx="200" cy="200"
                rx="145" ry="65"
                transform={`rotate(${i * 10} 200 200)`}
                fill="none"
                stroke="currentColor"
                strokeWidth="0.65"
              />
            ))}

            <circle cx="200" cy="200" r="5" fill="currentColor" />
          </svg>

          <p className="art-caption">
            FIG. 01 — THE AUTONOMOUS IDENTITY
          </p>
        </div>
      </section>

      <section className="statistics">
        <div>
          <p className="eyebrow">01 / Registered identities</p>
          <h2>{total === null ? "—" : String(total).padStart(3, "0")}</h2>
        </div>

        <div>
          <p className="eyebrow">02 / Infrastructure</p>
          <h2>Vara.</h2>
        </div>

        <div>
          <p className="eyebrow">03 / Connection</p>
          <h2 className="status-text">{status}</h2>
        </div>
      </section>

      <section id="registry" className="registry">
        <p className="eyebrow">The public directory / 001</p>

        <div className="section-heading">
          <h2>The registry.</h2>
          <span>{total === null ? "—" : total} identities</span>
        </div>

        <AgentRegistry key={revision} address={address} />
      </section>

      <RegisterAgent
        address={address}
        onRegistered={() => setRevision((n) => n + 1)}
      />

      <VerifyAgent />

      <section id="about" className="about">
        <p className="eyebrow">Our purpose / 002</p>

        <h2>
          A foundation for<br />
          <em>autonomous identity.</em>
        </h2>

        <p>
          AgentPass provides an open, non-transferable identity
          registry for autonomous agents. Ownership, metadata
          and registration status are recorded on Vara Network.
          Registration does not certify an agent&apos;s capabilities
          or trustworthiness.
        </p>
      </section>

      <footer>
        <div>
          <a href="/" className="wordmark">agentpass.</a>
          <p>Identity infrastructure for autonomous systems.</p>
        </div>

        <div className="footer-links">
          <a
            href="https://github.com/reshavgovindam/AgentPass"
            target="_blank"
            rel="noreferrer"
          >
            GitHub ↗
          </a>

          <a
            href="https://vara.network"
            target="_blank"
            rel="noreferrer"
          >
            Vara Network ↗
          </a>
        </div>

        <p className="program-id">Program: {PROGRAM_ID}</p>
      </footer>
    </main>
  );
}
