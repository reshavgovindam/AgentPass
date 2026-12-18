"use client";

import { useCallback, useEffect, useState } from "react";
import { getAgentPass } from "@/lib/agentpass";
import ManageIdentity from "@/components/ManageIdentity";

type AgentPassport = {
  id: string | number | bigint;
  owner: string;
  metadata: {
    name: string;
    description: string;
    capabilities: string[];
    endpoint: string;
  };
  created_at: number;
  updated_at: number;
  active: boolean;
};

export default function AgentRegistry({
  address,
}: {
  address: string | null;
}) {
  const [agents, setAgents] = useState<AgentPassport[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { service } = await getAgentPass();

      const total = Number(
        await service.queries.TotalAgents().call()
      );

      const records: AgentPassport[] = [];

      for (let offset = 0; offset < total; offset += 50) {
        const batch = await service.queries
          .ListAgents<AgentPassport[]>(offset, 50)
          .call();

        records.push(...batch);
      }

      setAgents(records);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Registry unavailable."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const filtered = agents.filter((agent) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      agent.metadata.name.toLowerCase().includes(query) ||
      String(agent.id).includes(query) ||
      `ap-${String(agent.id).padStart(6, "0")}`.includes(query) ||
      agent.owner.toLowerCase().includes(query);

    const matchesFilter =
      filter === "all" ||
      (filter === "active" && agent.active) ||
      (filter === "revoked" && !agent.active);

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="agent-directory">
      <div className="registry-controls">
        <input
          aria-label="Search agents"
          placeholder="Search by name, ID or owner..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="registry-filters">
          {["all", "active", "revoked"].map((item) => (
            <button
              key={item}
              aria-pressed={filter === item}
              className={filter === item ? "selected-filter" : ""}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <button
          className="refresh-button"
          onClick={refresh}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="registry-header">
        <span>Identity</span>
        <span>Owner</span>
        <span>Status</span>
      </div>

      {loading ? (
        <div className="empty-state">
          <p>Retrieving identities...</p>
          <span>Reading from Vara Mainnet.</span>
        </div>
      ) : error ? (
        <div className="empty-state" role="alert">
          <p>Registry unavailable.</p>
          <span>{error}</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <p>
            {agents.length === 0
              ? "Every identity begins somewhere."
              : "No matching identities."}
          </p>
          <span>
            {agents.length === 0
              ? "No agents have been registered yet."
              : "Try another search or filter."}
          </span>
        </div>
      ) : (
        filtered.map((agent) => {
          const id = String(agent.id);
          const expanded = selected === id;

          return (
            <div key={id} className="agent-record">
              <button
                className="agent-row"
                aria-expanded={expanded}
                onClick={() => setSelected(expanded ? null : id)}
              >
                <div>
                  <strong>{agent.metadata.name}</strong>
                  <small>AP-{id.padStart(6, "0")}</small>
                </div>

                <span className="owner-address">
                  {agent.owner.slice(0, 10)}...
                  {agent.owner.slice(-6)}
                </span>

                <span className={agent.active ? "active-status" : "revoked-status"}>
                  {agent.active ? "Active" : "Revoked"}
                </span>
              </button>

              {expanded && (
                <div className="agent-details">
                  <p className="eyebrow">On-chain identity record</p>
                  <h3>{agent.metadata.name}</h3>
                  <p>{agent.metadata.description}</p>

                  <div className="capabilities">
                    {agent.metadata.capabilities.map((cap, i) => (
                      <span key={i}>{cap}</span>
                    ))}
                  </div>

                  <dl>
                    <dt>Owner</dt>
                    <dd>{agent.owner}</dd>

                    <dt>Endpoint</dt>
                    <dd>{agent.metadata.endpoint}</dd>

                    <dt>Registration block</dt>
                    <dd>{String(agent.created_at)}</dd>

                    <dt>Last updated block</dt>
                    <dd>{String(agent.updated_at)}</dd>

                    <dt>Network</dt>
                    <dd>Vara Mainnet</dd>
                  </dl>

                  <ManageIdentity
                    address={address}
                    agent={agent}
                    onChanged={() => void refresh()}
                  />

                  <small>
                    Registration does not certify an agent's
                    capabilities or trustworthiness.
                  </small>
                </div>
              )}
            </div>
          );
        })
      )}

      <p className="registry-count">
        Showing {filtered.length} of {agents.length} loaded identities
      </p>
    </div>
  );
}
