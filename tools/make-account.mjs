import fs from 'node:fs';
import {
  ConcordiumHdWallet, createCredentialPayload, getAccountAddress,
  signCredentialTransaction, serializeCredentialDeploymentPayload,
  serializeCredentialDeploymentTransactionForSubmission,
  getCredentialDeploymentTransactionHash, TransactionExpiry,
} from '@concordium/web-sdk';

const seedHex = fs.readFileSync('.ccdata/seed-hex.txt','utf8').trim();
const idObjFile = JSON.parse(fs.readFileSync('.ccdata/id-object.json','utf8'));
const idObject = idObjFile.identityObject.value;
const globalContext = JSON.parse(fs.readFileSync('/tmp/globalcontext.json','utf8'));
const ipInfos = JSON.parse(fs.readFileSync('/tmp/ipinfo.json','utf8'));
const ip0 = ipInfos.find((p) => p.ipInfo.ipIdentity === 0);

const CRED_NUMBER = 0;
const wallet = ConcordiumHdWallet.fromHex(seedHex, 'Testnet');
const signingKey = wallet.getAccountSigningKey(0, 0, CRED_NUMBER);
const publicKey = wallet.getAccountPublicKey(0, 0, CRED_NUMBER);

const expiry = TransactionExpiry.futureMinutes(60);
const payload = createCredentialPayload({
  ipInfo: ip0.ipInfo, globalContext, arsInfos: ip0.arsInfos, idObject,
  revealedAttributes: [], credNumber: CRED_NUMBER, seedAsHex: seedHex,
  net: 'Testnet', identityIndex: 0,
}, expiry);

const credId = payload.unsignedCdi.credId;
const address = getAccountAddress(credId);
const signature = await signCredentialTransaction(payload, signingKey.toString('hex'));
const rawPayload = serializeCredentialDeploymentPayload([signature], payload);
const serialized = serializeCredentialDeploymentTransactionForSubmission(payload, [signature]);
const txHash = getCredentialDeploymentTransactionHash(payload, [signature]);

fs.writeFileSync('.ccdata/cred-deploy-payload.hex', rawPayload.toString('hex'));
fs.writeFileSync('.ccdata/cred-deploy-full.hex', serialized.toString('hex'));
const acct = { address: address.address ?? address, credId, txHash, expiryEpochSeconds: Number(payload.expiry.expiryEpochSeconds), createdAt: new Date().toISOString() };
fs.writeFileSync('.ccdata/account.json', JSON.stringify(acct, null, 2));
console.log('ACCOUNT:', acct.address);
console.log('TXHASH :', acct.txHash);
console.log('expiry:', acct.expiryEpochSeconds, 'payload bytes:', rawPayload.length);
