import { ConcordiumGRPCClient } from '@concordium/web-sdk';
import { GrpcTransport } from '@protobuf-ts/grpc-transport';
import { ChannelCredentials } from '@grpc/grpc-js';
import fs from 'fs';

const transport = new GrpcTransport({
  host: 'grpc.testnet.concordium.com:20000',
  channelCredentials: ChannelCredentials.createSsl(),
});
const c = new ConcordiumGRPCClient(transport);
const p = await c.getCryptographicParameters();
fs.writeFileSync('/tmp/globalcontext.json', JSON.stringify(p));
console.log('ok, genesisString:', p.genesisString);
process.exit(0);
