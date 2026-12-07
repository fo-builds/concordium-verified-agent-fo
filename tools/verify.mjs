import { ConcordiumGRPCClient, AccountAddress } from '@concordium/web-sdk';
import { GrpcTransport } from '@protobuf-ts/grpc-transport';
import { ChannelCredentials } from '@grpc/grpc-js';
import fs from 'fs';

const transport = new GrpcTransport({
  host: 'grpc.testnet.concordium.com:20000',
  channelCredentials: ChannelCredentials.createSsl(),
});
const c = new ConcordiumGRPCClient(transport);
const acct = JSON.parse(fs.readFileSync('.ccdata/account.json','utf8'));
const addr = AccountAddress.fromBase58(acct.address);
try {
  const info = await c.getAccountInfo(addr);
  console.log('ACCOUNT ON CHAIN');
  console.log('amount raw:', String(info.accountAmount));
  console.log('nonce:', String(info.accountNonce));
} catch (e) {
  console.log('getAccountInfo failed:', (e && e.message ? e.message : String(e)).slice(0,300));
}
try {
  const s = await c.getBlockItemStatus(acct.txHash);
  const os = s.outcome?.epochStatus ?? {};
  console.log('tx finalized:', s.isFinalized, '| outcome keys:', Object.keys(os));
  console.log('outcome summary:', JSON.stringify(os).slice(0,300));
} catch (e) {
  console.log('tx status failed:', (e && e.message ? e.message : String(e)).slice(0,300));
}
process.exit(0);
