import { ConcordiumHdWallet, createIdentityRequestWithKeys } from '@concordium/web-sdk';
import { generateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import fs from 'fs';

const ips = JSON.parse(fs.readFileSync('/tmp/ipinfo.json','utf8'));
const idp = ips.find(i => i.ipInfo.ipIdentity === 0);
const cryptoParams = JSON.parse(fs.readFileSync('/tmp/globalcontext.json','utf8'));

const seed = generateMnemonic(wordlist, 256);
const wallet = ConcordiumHdWallet.fromSeedPhrase(seed, 'Testnet');
const ipIdentity = idp.ipInfo.ipIdentity;
const identityIndex = 0;
const idCredSec = wallet.getIdCredSec(ipIdentity, identityIndex).toString('hex');
const prfKey = wallet.getPrfKey(ipIdentity, identityIndex).toString('hex');
const blindingRandomness = wallet.getSignatureBlindingRandomness(ipIdentity, identityIndex).toString('hex');
const arThreshold = Math.min(Object.keys(idp.arsInfos).length - 1, 255);
const request = createIdentityRequestWithKeys({
  arsInfos: idp.arsInfos, arThreshold, ipInfo: idp.ipInfo,
  globalContext: cryptoParams, idCredSec, prfKey, blindingRandomness,
});
const json = JSON.stringify(request, null, 2);
fs.writeFileSync('/tmp/identity_request.json', json);
fs.writeFileSync('/tmp/wallet_seed.txt', seed + '\n');
console.log('identity request written, bytes:', json.length);
