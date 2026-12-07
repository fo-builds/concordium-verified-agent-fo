#!/usr/bin/env python3
import json, struct, subprocess, sys

acct = json.load(open(".ccdata/account.json"))
expiry = acct["expiryEpochSeconds"]
payload = bytes.fromhex(open(".ccdata/cred-deploy-payload.hex").read().strip())

def varint(n):
    out = bytearray()
    while True:
        b = n & 0x7F; n >>= 7
        if n: out.append(b | 0x80)
        else: out.append(b); break
    return bytes(out)

def field_bytes(no, data):
    return bytes([(no << 3) | 2]) + varint(len(data)) + data

tt = b"\x08" + varint(expiry)
cd = field_bytes(1, tt) + field_bytes(2, payload)
msg = field_bytes(2, cd)
frame = b"\x00" + struct.pack(">I", len(msg)) + msg
open("/tmp/sbi-frame.bin","wb").write(frame)

subprocess.run([
    "curl","-s","-i","--max-time","90","-X","POST",
    "https://grpc.testnet.concordium.com:20000/concordium.v2.Queries/SendBlockItem",
    "-H","Content-Type: application/grpc-web+proto",
    "-H","Accept: application/grpc-web+proto",
    "-H","X-Grpc-Web: 1",
    "--data-binary","@/tmp/sbi-frame.bin",
    "-o","/tmp/sbi-out.bin"], capture_output=True, text=True)

raw = open("/tmp/sbi-out.bin","rb").read()
idx = None
for i in range(len(raw)-5):
    if raw[i] in (0x00,0x80) and struct.unpack(">I", raw[i+1:i+5])[0] < 200:
        idx = i; break
tx_hash = status = None
if idx is not None:
    body = raw[idx:]; i = 0
    while i < len(body):
        flag = body[i]; ln = struct.unpack(">I", body[i+1:i+5])[0]
        p = body[i+5:i+5+ln]
        if flag == 0x00 and p and p[0] == 0x0A:
            tx_hash = p[2:2+p[1]].hex()
        if flag == 0x80: status = p.decode("utf-8","replace")
        i += 5 + ln
print("address:", acct["address"])
print("expected:", acct["txHash"])
print("returned:", tx_hash)
print("trailers:", status)
sys.exit(0 if tx_hash and tx_hash == acct["txHash"] else 1)
