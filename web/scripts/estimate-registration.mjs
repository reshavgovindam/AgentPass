import { GearApi } from '@gear-js/api';
import { SailsProgram } from 'sails-js';
import { SailsIdlParser } from 'sails-js/parser';
import { readFileSync } from 'node:fs';

const parser = new SailsIdlParser();
await parser.init();

const program = new SailsProgram(
  parser.parse(
    readFileSync('public/contracts/agentpass.idl', 'utf8')
  )
);

const api = await GearApi.create({
  providerAddress: 'wss://rpc.vara.network'
});

try {
  program.setApi(api);
  program.setProgramId(
    '0xe8dc7776bab20e7042404d5b77eb392ee148778b21f2d451c959ba57b224df76'
  );

  const service = program.services.Agentpass;

  const tx = service.functions.RegisterAgent({
    name: 'Atlas',
    description: 'A demonstration agent for testing decentralized identity registration, ownership verification and lifecycle management on Vara Network.',
    capabilities: [
      'Identity demonstration',
      'Registry testing'
    ],
    endpoint: 'https://github.com/reshavgovindam/AgentPass'
  }).withAccount(
    '5EuvnfsZ4Q6pbmnTXre3RPVbCERc2KT3BrfW1ab2iFAmB2Ph'
  ).withValue(0n);

  await tx.calculateGas(false, 10);

  console.log('Gas estimate:', tx.gasInfo);
  console.log('Estimated extrinsic fee:',
    (await tx.transactionFee()).toString()
  );
  console.log('Token decimals:', api.registry.chainDecimals[0]);
  console.log('Registered identities:',
    await service.queries.TotalAgents().call()
  );
  console.log('ESTIMATION COMPLETE');
} finally {
  await api.disconnect();
}
