import fs from 'node:fs';
import {
  AccountAddress, buildBasicAccountSigner, CcdAmount, ConcordiumHdWallet,
  ContractAddress, Energy, Parameter, ReceiveName, Transaction, TransactionExpiry,
} from '@concordium/web-sdk';
import { ConcordiumGRPCNodeClient } from '@concordium/web-sdk/nodejs';
import { credentials } from '@grpc/grpc-js';

const mcp = JSON.parse(fs.readFileSync('.ccdata/agent/build_seturi.json','utf8'));
const seedHex = fs.readFileSync('.ccdata/seed-hex.txt','utf8').trim();
const agentAddress = JSON.parse(fs.readFileSync('.ccdata/account.json','utf8')).address;

const wallet = ConcordiumHdWallet.fromHex(seedHex, 'Testnet');
const agentKey = wallet.getAccountSigningKey(0, 0, 0).toString('hex');
const agentSigner = buildBasicAccountSigner(agentKey);
const agentAddr = AccountAddress.fromBase58(agentAddress);

const grpc = new ConcordiumGRPCNodeClient('grpc.testnet.concordium.com', 20000, credentials.createSsl());
const nonceRes = await grpc.getNextAccountNonce(agentAddr);
console.log('agent nonce:', nonceRes.nonce.toString());

const signable = Transaction.updateContract(
  {
    amount: CcdAmount.fromMicroCcd(0n),
    address: ContractAddress.create(mcp.contract_address.index, mcp.contract_address.subindex),
    receiveName: ReceiveName.fromString(mcp.receive_name),
    message: Parameter.fromJSON(mcp.parameter_hex),
  },
  Energy.create(BigInt(mcp.suggested_energy))
)
  .addMetadata({
    sender: agentAddr,
    nonce: nonceRes.nonce,
    expiry: TransactionExpiry.fromEpochSeconds(Math.floor(Date.now()/1000) + 600),
  })
  .build();
const finalized = await Transaction.signAndFinalize(signable, agentSigner);
const txHash = await grpc.sendTransaction(finalized);
const txHashHex = typeof txHash === 'string' ? txHash : Buffer.from(txHash).toString('hex');
console.log('SUBMITTED tx:', txHashHex);
fs.writeFileSync('.ccdata/agent/registry-seturi.json', JSON.stringify({ txHash: txHashHex, contract: mcp.contract_address, parameter: mcp.parameter_hex, submittedAt: new Date().toISOString() }, null, 2));
process.exit(0);
