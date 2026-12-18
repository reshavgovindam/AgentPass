import { readFileSync } from 'node:fs';
import { GearApi } from '@gear-js/api';
import { SailsProgram } from 'sails-js';
import { SailsIdlParser } from 'sails-js/parser';

const PROGRAM_ID =
  '0xe8dc7776bab20e7042404d5b77eb392ee148778b21f2d451c959ba57b224df76';

let api;

try {
  console.log('Initializing Sails v2 parser...');

  const parser = new SailsIdlParser();
  await parser.init();

  const idl = readFileSync(
    new URL('../../deployment/agentpass.idl', import.meta.url),
    'utf8'
  );

  const doc = parser.parse(idl);
  const program = new SailsProgram(doc);

  console.log('IDL parsed successfully');
  console.log('Services:', Object.keys(program.services));

  console.log('Connecting to Vara Mainnet...');

  api = await GearApi.create({
    providerAddress: 'wss://rpc.vara.network',
  });

  program.setApi(api);
  program.setProgramId(PROGRAM_ID);

  const service = program.services.Agentpass;

  console.log('Available queries:', Object.keys(service.queries));
  console.log('Available functions:', Object.keys(service.functions));

  const total = await service.queries.TotalAgents().call();

  console.log('Total registered agents:', total);

  const agents = await service.queries.ListAgents(0, 10).call();

  console.log('Registered agents:', agents);

  console.log('AGENTPASS MAINNET QUERY SUCCESSFUL');

} catch (error) {
  console.error('Query failed:', error);
  process.exitCode = 1;
} finally {
  if (api) await api.disconnect();
}
