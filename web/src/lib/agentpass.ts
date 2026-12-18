import { GearApi } from '@gear-js/api';
import { SailsProgram } from 'sails-js';
import { SailsIdlParser } from 'sails-js/parser';

export const PROGRAM_ID =
  '0xe8dc7776bab20e7042404d5b77eb392ee148778b21f2d451c959ba57b224df76';

export const RPC_URL = 'wss://rpc.vara.network';

async function initialize() {
  const parser = new SailsIdlParser();
  await parser.init();

  const response = await fetch('/contracts/agentpass.idl');

  if (!response.ok) {
    throw new Error('Unable to load AgentPass IDL');
  }

  const idl = await response.text();
  const program = new SailsProgram(parser.parse(idl));

  const api = await GearApi.create({
    providerAddress: RPC_URL,
  });

  program.setApi(api);
  program.setProgramId(PROGRAM_ID);

  return {
    api,
    program,
    service: program.services.Agentpass,
  };
}

let connection: ReturnType<typeof initialize> | null = null;

export function getAgentPass() {
  if (!connection) {
    connection = initialize().catch((error) => {
      connection = null;
      throw error;
    });
  }

  return connection;
}

export async function getTotalAgents() {
  const { service } = await getAgentPass();
  return Number(await service.queries.TotalAgents().call());
}

export async function listAgents(offset = 0, limit = 50) {
  const { service } = await getAgentPass();
  return service.queries.ListAgents(offset, limit).call();
}

export async function getAgent(id: bigint) {
  const { service } = await getAgentPass();
  return service.queries.GetAgent(id).call();
}

export async function verifyAgent(id: bigint) {
  const { service } = await getAgentPass();
  return service.queries.VerifyAgent(id).call();
}

export type AgentMetadata = {
  name: string;
  description: string;
  capabilities: string[];
  endpoint: string;
};

export async function registerAgent(
  address: string,
  metadata: AgentMetadata,
  onProgress?: (message: string) => void,
  onReceipt?: (hash: string) => void
) {
  const { web3FromAddress } = await import(
    "@polkadot/extension-dapp"
  );

  const { api, service } = await getAgentPass();
  const injector = await web3FromAddress(address);

  const transaction = service.functions
    .RegisterAgent(metadata)
    .withAccount(address, {
      signer: injector.signer,
    })
    .withValue(BigInt(0));

  onProgress?.("Estimating network fees...");
  await transaction.calculateGas(false, 10);

  const fee = await transaction.transactionFee();
  const decimals = api.registry.chainDecimals[0] ?? 12;
  const estimate = Number(fee) / 10 ** decimals;

  if (!window.confirm(
    "Register identity on Vara Mainnet?\\n\\n" +
    "Estimated transaction fee: " +
    estimate.toFixed(6) + " VARA\\n" +
    "Additional execution gas costs may apply."
  )) {
    throw new Error("Registration cancelled.");
  }

  onProgress?.("Waiting for wallet approval...");

  const result = await transaction.signAndSend();

  onReceipt?.(result.txHash);
  onProgress?.("Transaction included. Awaiting confirmation...");

  const [response, finalized] = await Promise.all([
    result.response(),
    result.isFinalized,
  ]);

  return {
    response,
    finalized,
    txHash: result.txHash,
    messageId: result.msgId,
    blockHash: result.blockHash,
  };
}

export async function manageAgent(
  address: string,
  id: bigint,
  action: "update" | "revoke",
  metadata?: AgentMetadata,
  onProgress?: (message: string) => void,
  onReceipt?: (hash: string) => void
) {
  const { web3FromAddress } = await import(
    "@polkadot/extension-dapp"
  );

  const { api, service } = await getAgentPass();

  const injector = await web3FromAddress(address);

  if (action === "update" && !metadata) {
    throw new Error("Agent metadata is required.");
  }

  const transaction =
    action === "update"
      ? service.functions.UpdateAgent(id, metadata)
      : service.functions.RevokeAgent(id);

  transaction
    .withAccount(address, {
      signer: injector.signer,
    })
    .withValue(BigInt(0));

  onProgress?.("Estimating network fees...");

  await transaction.calculateGas(false, 10);

  const fee = await transaction.transactionFee();
  const decimals = api.registry.chainDecimals[0] ?? 12;
  const estimatedFee = Number(fee) / 10 ** decimals;

  const confirmed = window.confirm(
    `${action === "revoke"
      ? "Permanently revoke this identity?"
      : "Update this identity?"}\n\n` +
    `Estimated transaction fee: ${estimatedFee.toFixed(6)} VARA\n` +
    "Additional execution gas costs may apply.\n\n" +
    "Continue to wallet approval?"
  );

  if (!confirmed) {
    throw new Error("Transaction cancelled.");
  }

  onProgress?.("Waiting for wallet approval...");

  const result = await transaction.signAndSend();

  onReceipt?.(result.txHash);
  onProgress?.("Transaction included. Awaiting confirmation...");

  const [response, finalized] = await Promise.all([
    result.response(),
    result.isFinalized,
  ]);

  if (!finalized) {
    throw new Error("Transaction finalization not confirmed.");
  }

  if (!response || typeof response !== "object") {
    throw new Error("Unexpected program response.");
  }

  const failure = response.err ?? response.Err;

  if (failure !== undefined) {
    throw new Error(
      `Operation rejected: ${JSON.stringify(failure)}`
    );
  }

  const success = response.ok ?? response.Ok;

  if (success == null || success === false) {
    throw new Error("Operation could not be confirmed.");
  }

  return {
    response,
    txHash: result.txHash,
    finalized,
  };
}

export async function isIdentityOwner(
  address: string,
  owner: string
) {
  const { api } = await getAgentPass();

  return (
    api.registry.createType("AccountId", address)
      .toHex().toLowerCase() === owner.toLowerCase()
  );
}
