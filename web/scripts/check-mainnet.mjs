import { GearApi } from '@gear-js/api';

const PROGRAM_ID =
  '0xe8dc7776bab20e7042404d5b77eb392ee148778b21f2d451c959ba57b224df76';

let api;

try {
  console.log('Connecting to Vara Mainnet...');

  api = await GearApi.create({
    providerAddress: 'wss://rpc.vara.network',
  });

  console.log('Connected successfully');

  const chain = await api.rpc.system.chain();
  const header = await api.rpc.chain.getHeader();

  console.log('Network:', chain.toString());
  console.log('Current block:', header.number.toString());
  console.log('Program ID:', PROGRAM_ID);

  const exists = await api.program.exists(PROGRAM_ID);

  console.log('Program exists:', exists);

} catch (error) {
  console.error('Verification failed:', error);
  process.exitCode = 1;
} finally {
  if (api) await api.disconnect();
}
