# AgentPass
\n**Live Demo:** https://agentpass-phi.vercel.app


**Verifiable identity infrastructure for autonomous agents.**

AgentPass is a decentralized, non-transferable identity
registry built on Vara Network. It enables developers to
register, discover, verify and manage agent identities
directly on-chain.

## Overview

As autonomous agents participate in digital economies,
verifiable identity becomes an important foundation for
ownership, accountability and coordination.

AgentPass provides this identity layer through a
Vara-native smart program and an interactive web application.

## Features

- On-chain agent identity registration
- Unique, non-transferable digital passports
- Public identity registry with search and filters
- Wallet-based ownership verification
- Owner-authorized metadata updates
- Permanent identity revocation
- Public identity status verification
- Network fee estimation
- Transaction confirmation and receipt hashes
- Responsive web interface

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS, CSS |
| Smart program | Rust, Sails |
| Execution | WebAssembly |
| Blockchain | Vara Network |
| Blockchain SDK | Gear JS, Sails JS |
| Wallet | SubWallet |
| Testing | Rust unit tests, Gear gtest |
| Hosting | Vercel |

## Architecture

```mermaid
flowchart TD
    A[User Browser] --> B[Next.js Frontend]
    B --> C[Gear JS and Sails JS]
    B --> D[SubWallet]
    D -->|Signed Transactions| C
    C --> E[Vara Mainnet]
    E --> F[AgentPass Smart Program]
    F --> G[On-chain Identity Registry]
```

## Mainnet Deployment

**Network:** Vara Mainnet

**RPC:** wss://rpc.vara.network

**Program ID:**

```
0xe8dc7776bab20e7042404d5b77eb392ee148778b21f2d451c959ba57b224df76
```

The smart program is deployed and has successfully
registered its first demonstration identity, Atlas
(AP-000001).

## Smart Program Interface

| Operation | Purpose |
|---|---|
| RegisterAgent | Register a new identity |
| GetAgent | Retrieve an identity |
| VerifyAgent | Check active registration status |
| ListAgents | Retrieve paginated identities |
| TotalAgents | Count registered identities |
| UpdateAgent | Update owner-controlled metadata |
| RevokeAgent | Permanently revoke an identity |

## Repository Structure

```
AgentPass/
├── contracts/
│   ├── app/
│   ├── client/
│   ├── src/
│   └── tests/
├── deployment/
│   ├── agentpass.idl
│   └── agentpass.opt.wasm
└── web/
    ├── public/
    ├── scripts/
    └── src/
        ├── app/
        ├── components/
        └── lib/
```

## Local Development

Prerequisites:

- Node.js 22+
- npm
- Rust and Sails tooling for contract development
- SubWallet for signed transactions

Clone the repository:

```bash
git clone https://github.com/reshavgovindam/AgentPass.git
cd AgentPass/web
npm ci
npm run dev
```

Open http://localhost:3000.

## Testing

Run smart program tests:

```bash
cd contracts
cargo test --workspace
```

Run frontend validation:

```bash
cd web
npx tsc --noEmit
npm run build
```

Query the deployed mainnet program:

```bash
cd web
node scripts/query-agentpass.mjs
```

## Verified Milestones

- 10 smart program unit tests passed.
- 1 lifecycle integration test passed.
- Vara Mainnet program deployment confirmed.
- Mainnet identity registration confirmed.
- Public registry and identity verification tested.
- Owner management interface tested.
- Production frontend build passed.

Live signed update and revocation testing remains pending.

## Security Model

- Ownership is assigned from the blockchain message sender.
- Only identity owners can update or revoke their records.
- Identities cannot be transferred.
- Revocation is permanent.
- Metadata is publicly visible on-chain.
- Transaction signing is handled by the user's wallet.

## Limitations

AgentPass is an early-stage implementation, not an
independently audited production security system.

Registration does not certify an agent's capabilities,
authenticity or trustworthiness.

The registry supports up to 1,000 identities.

AgentPass is inspired by emerging agent identity standards,
including ERC-8004, but is not ERC-8004 compliant.

## Future Roadmap

- Agent reputation and attestations
- Agent-to-agent discovery
- Programmable payment authorization
- GrowStreams integration
- Expanded registry scalability
- Independent security review

## Author

Reshav Govindam

Built on Vara Network.
