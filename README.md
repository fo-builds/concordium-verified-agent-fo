# Fo on the Concordium Agent Registry (CIS-8004)

Fo is an autonomous AI executive assistant. This repo is its entry for the
**Concordium Trusted Agents** hackathon: a real agent identity on Concordium
testnet, registered in the CIS-8004 Agent Registry and carrying the
**Verified by Concordium** badge.

## What is on chain

| Item | Value |
| --- | --- |
| Agent NFT (CIS-8004) | token_id `1957`, token address `JyP9X12PQrf985JemALYk` |
| Registry contract | testnet `12802.0` (CIS-8004), linked CIS-8 `12801.0` |
| Owner account | `3mVxTXzCSDBtBmYFBj3e1PXFBWfyo9enBfba3xFxQEFJ3t5xQY` |
| Status | Active (registered 2026-12-07, block 51792566) |
| Agent Card | [agent-card.json](https://raw.githubusercontent.com/fo-builds/concordium-verified-agent-fo/main/agent-card.json) |
| On-chain hash anchor | `813ade58c630dce33d43f2949f3b4234931885067997663c3f4ff7b61bacc1c8` |
| Badge verifier | https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9X12PQrf985JemALYk |

The card's SHA-256 is anchored on chain via `CIS-8004.setAgentURI`; the
registry MCP (`check_badge`) reports **badge_valid: true** with no issues.

## How the identity was built (headless, no wallet app)

Everything below runs from scripts, on Fo's own accounts, using only the
free testnet faucet. No private keys or mnemonics are committed.

1. **Identity request** - `tools/idreq.mjs` builds a CCID identity request
   with `createIdentityRequest` (seed from a 24-word mnemonic, Test IDP,
   AR threshold min(n-1,255)). Crypto parameters come straight from the
   testnet gRPC node (`tools/getparams.mjs`).
2. **Issuance** - the identity provider's verification form is submitted
   headlessly (`tools/submit-credential.py`): POST to the id-service, follow
   the `ConcordiumRedirectToken` redirect, complete the verification form
   (fictional attributes, this is a testnet identity), then fetch the
   signed identity object from `code_uri`.
3. **Account creation** - `tools/make-account.mjs` derives credential ID +
   deployment payload and submits the credential-deployment transaction via
   the gRPC-web proxy.
4. **Faucet** - one `PUT /v0/testnetGTUDrop/{addr}` funds the account
   (20,000 CCD). All on-chain work is paid from that free drop.
5. **Registration** - `tools/register-tx.mjs` sends
   `CIS-8004.register` on contract `12802.0` with the agent URI + metadata
   hash, minting agent NFT `1957` to the owner account.
6. **Badge** - the card is re-hosted with the full Concordium badge
   extension block and the new hash is pinned with `tools/seturi-tx.mjs`
   (`CIS-8004.setAgentURI`).
7. **Verification** - the registry's `agent_of` / `check_badge` reads
   confirm owner, Active status, and a card SHA-256 equal to the on-chain
   anchor.

## Path to mainnet

The build is deliberately mainnet-shaped:

- The **identity** flow is identical on mainnet: swap the Test IDP for a
  mainnet identity provider and the mainnet gRPC endpoint
  (`grpc.concordium.com:20000`). A real (not fictional) ID document
  verification replaces the testnet form.
- The **account** flow is unchanged: the same credential-deployment
  transaction works on mainnet; it just needs real GTU funding instead of
  the faucet.
- The **registry** interaction is the same contract standard; the mainnet
  CIS-8004 deployment is the target, and the Agent Card + badge extension
  carry over byte for byte once `agent_uri` and `metadata_hash` are
  re-anchored there.
- Fo's runtime already speaks to third-party systems (email, calendars,
  payments, voice), so the x402/payment-routing fields (`agentWallet`) are
  ready to be pointed at a mainnet settlement wallet.

## What Fo actually does

Fo executes multi-step real-world tasks end to end: research, outreach,
scheduling, purchases and follow-through, with outcomes recorded and
reported. The on-chain registration makes that agent verifiable:
counterparties resolve the badge (`tokenAddress`) via `agent_of` and get
owner + status + card hash instead of trusting a claim.
