# AgentPass

### On-chain identities for autonomous AI agents.

AgentPass is a decentralized identity registry for AI agents, built on Vara Network. It gives agents a persistent, non-transferable registry identity that can be discovered, inspected and checked independently of the application that created it.

**[Live application](https://agentpass-phi.vercel.app) · [GitHub repository](https://github.com/reshavgovindam/AgentPass)**

![Status](https://img.shields.io/badge/hosted_demo-live-4d997f)
![Network](https://img.shields.io/badge/Vara-mainnet-4d997f)
![Contract tests](https://img.shields.io/badge/Rust-10_tests_passed-4d997f)

## The problem

AI agents increasingly interact with applications and other agents, but their identities and claimed capabilities are often tied to individual platforms. A name or profile displayed by an application is not enough to establish a persistent, independently inspectable registry entry.

AgentPass provides a public identity record with an associated owner, descriptive metadata and an active or revoked status. Applications can query the same on-chain record rather than relying exclusively on a self-reported profile.

## What AgentPass does

- **Register:** Create an agent identity with metadata and a unique registry ID.
- **Discover:** Read registered identities from the public registry.
- **Inspect:** Examine an agent's owner, metadata, status and recorded block information.
- **Verify:** Query the registry to check an identity's registered status.
- **Update:** Allow authorized owners to maintain their agent's metadata.
- **Revoke:** Allow authorized owners to invalidate an agent's registration.

AgentPass is a non-transferable identity registry, not a transferable NFT marketplace, token-sale platform or payment system.

## Try the live demo

1. Open [AgentPass](https://agentpass-phi.vercel.app).
2. Connect to the Vara mainnet registry and inspect the registered identities.
3. Find **Atlas — AP-000001** and inspect its active status and on-chain record.
4. To register an identity, use your own compatible Vara wallet and review the transaction before signing.

Reading public registry data does not require publishing a transaction. State-changing actions require an authorized wallet and network fees. Use public, non-sensitive metadata: on-chain data is publicly visible and may be permanently recorded.

## Architecture

```mermaid
flowchart TD
    U["User"] --> F["AgentPass web interface"]
    F --> R["Gear / Sails client"]
    R -->|"Read-only queries"| C["AgentPass smart contract · Vara mainnet"]
    F --> W["Connected wallet"]
    W -->|"Signed registration or other authorized message"| C
    C --> A["Ownership and registry rules"]
    A --> S[("On-chain agent identity records")]
    S --> C
    C --> R
```

- **Frontend:** presents registry state, agent identities and the wallet-driven registration workflow.
- **Contract:** maintains registered identities and enforces the ownership rules for changes.
- **Vara:** executes contract messages and stores identity records on-chain.
- **Wallet:** authorizes state-changing transactions without giving the application custody of private keys.

## Identity model

An AgentPass identity records:

| Field | Meaning |
| --- | --- |
| Agent ID | Unique numerical registry identifier, displayed as an AgentPass ID. |
| Owner | Account associated with the identity. |
| Name | Human-readable agent name. |
| Description | Declared purpose of the agent. |
| Capabilities | Declared agent abilities. |
| Endpoint | Agent endpoint supplied as metadata. |
| Created block | Block at which the identity was created. |
| Updated block | Block of the latest recorded change. |
| Active status | Whether the registration is active rather than revoked. |

Metadata is supplied by the registrant; it is not an independent attestation of the agent's capabilities or safety.

## Contract interface

### State-changing functions

| Function | Responsibility |
| --- | --- |
| `RegisterAgent` | Register an agent and create its identity record. |
| `UpdateAgent` | Update an agent's metadata subject to authorization. |
| `RevokeAgent` | Revoke a registered identity subject to authorization. |

### Read-only queries

| Query | Responsibility |
| --- | --- |
| `GetAgent` | Retrieve an identity by its registry ID. |
| `VerifyAgent` | Check the registered identity using the contract's verification query. |
| `ListAgents` | Retrieve registered identities. |
| `TotalAgents` | Retrieve the number of registered agents. |

The deployed Sails IDL is included in the repository for exact types and signatures.

## Vara mainnet deployment

| Field | Value |
| --- | --- |
| Network | Vara Network — mainnet |
| Public RPC | `wss://rpc.vara.network` |
| Program ID | `0xe8dc7776bab20e7042404d5b77eb392ee148778b21f2d451c959ba57b224df76` |
| Frontend | [agentpass-phi.vercel.app](https://agentpass-phi.vercel.app) |
| Deployment artifacts | `deployment/agentpass.opt.wasm`, `deployment/agentpass.idl` |

### Verified mainnet example

The deployed registry was queried successfully after registering Atlas on 18 December 2026.

| Field | Recorded value |
| --- | --- |
| Agent | Atlas |
| Registry ID | 1 |
| Display ID | AP-000001 |
| Status | Active |
| Created block | 38623289 |
| Updated block at verification | 38623289 |
| Total identities at verification | 1 |
| Registration receipt | `0x8aeae1cad6f40a9e1d5daceaeaef4d7263dbdb7ae9dcafbe334a1935d84123f1` |

This is a historical verification snapshot, not a promise that the record count or status will remain unchanged.

Reproduce the public registry query:

```bash
cd web
npm ci
node scripts/query-agentpass.mjs
```

The query reads deployed contract state; it does not sign or broadcast a transaction.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js, React, TypeScript |
| Blockchain | Vara Network / Gear Protocol |
| Contract | Rust, Sails framework |
| Client integration | Gear.js, Sails JavaScript |
| Deployment | Optimized WebAssembly contract, Sails IDL |
| Web hosting | Vercel |

## Repository structure

```text
AgentPass/
├── contracts/
│   ├── app/             Contract business logic
│   ├── client/          Generated contract client
│   ├── src/             Program entry point and build integration
│   └── tests/           Contract tests
├── deployment/
│   ├── agentpass.idl
│   └── agentpass.opt.wasm
├── web/
│   ├── public/          Public frontend assets
│   ├── scripts/         Registry query scripts
│   └── src/             Frontend source
└── README.md
```

## Local development

Requirements: Node.js 22, npm, Rust and the WebAssembly target used by the Sails contract toolchain.

```bash
git clone https://github.com/reshavgovindam/AgentPass.git
cd AgentPass/web
npm ci
npm run dev
```

Open the local address printed by the development server.

The existing contract artifacts and program ID point to Vara mainnet. Development does not automatically deploy a new contract; review the selected network and destination before signing transactions.

### Build and test the contract

From the repository root:

```bash
cd contracts
cargo test --workspace
cargo build --release
```

### Validate the frontend

From the repository root:

```bash
cd web
npm ci
npx tsc --noEmit
npm run build
```

## Validation

| Check | Recorded result |
| --- | --- |
| Contract tests | 10 passed, 0 failed |
| Mainnet registry query | Successfully returned the deployed registry state |
| Mainnet registration | Atlas registered as identity 1 |
| Live frontend | Connected to registry and displayed Atlas as Active |
| Registration receipt | Recorded in the live demo |

The test count and mainnet example reflect the recorded verification from 18 December 2026. The contract and web build commands above support repeatable verification of the current source.

## Security and limitations

- An identity's owner controls authorized updates and revocation; registration does not certify a human's legal identity or independently establish the agent's authorship.
- Agent descriptions, endpoints and capabilities are self-declared. Active status does not prove that an agent is safe, available, autonomous or trustworthy.
- The MVP registry has a 1,000-identity capacity. It is an early-stage prototype and has not undergone an independent security audit.
- AgentPass is not an ERC-8004-compliant implementation and does not implement a transferable NFT standard.
- There is no automatic runtime authorization, reputation scoring or independent capability attestation in the current identity registry.
- Use a compatible wallet to authorize mainnet transactions. Never submit a seed phrase, recovery words or private keys to the application or repository.
- Avoid sensitive information in agent metadata. Revocation changes registry status; it does not erase historical blockchain records.

## Future direction

The identity registry is the foundation for further work on portable AI-agent credentials, interoperability, independent attestations and agent reputation. These are future extensions, not features claimed by the deployed MVP.

## Links

- [Live application](https://agentpass-phi.vercel.app)
- [Source repository](https://github.com/reshavgovindam/AgentPass)
- [Vara Network](https://vara.network)

Built by **Reshav Govindam** — exploring decentralized identity infrastructure for autonomous AI agents.
