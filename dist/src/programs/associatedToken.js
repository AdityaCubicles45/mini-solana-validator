"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleAtaInstruction = void 0;
const web3_js_1 = require("@solana/web3.js");
const state_1 = require("../state");
const TOKEN_PROGRAM_ID = new web3_js_1.PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
const ATA_PROGRAM_ID = new web3_js_1.PublicKey("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");
const handleAtaInstruction = (ix, tx) => {
    const data = ix.data;
    if (ix.keys.length < 6) {
        throw new Error("ATA: missing accounts");
    }
    const payerMeta = ix.keys[0];
    const ataMeta = ix.keys[1];
    const ownerMeta = ix.keys[2];
    const mintMeta = ix.keys[3];
    const ataAddress = ataMeta.pubkey.toBase58();
    const [expectedAta] = web3_js_1.PublicKey.findProgramAddressSync([ownerMeta.pubkey.toBuffer(), TOKEN_PROGRAM_ID.toBuffer(), mintMeta.pubkey.toBuffer()], ATA_PROGRAM_ID);
    if (expectedAta.toBase58() !== ataAddress) {
        throw new Error("ATA: invalid associated token address");
    }
    const existingAta = state_1.state.getAccount(ataAddress);
    if (existingAta && (existingAta.lamports > 0 || existingAta.data[0].length > 0)) {
        throw new Error("ATA: account already exists");
    }
    const rent = (165 + 128) * 2;
    const payerAccount = state_1.state.getAccount(payerMeta.pubkey.toBase58());
    if (!payerAccount || payerAccount.lamports < rent) {
        throw new Error("ATA: insufficient funds for rent");
    }
    payerAccount.lamports -= rent;
    const dataBuffer = Buffer.alloc(165);
    mintMeta.pubkey.toBuffer().copy(dataBuffer, 0);
    ownerMeta.pubkey.toBuffer().copy(dataBuffer, 32);
    dataBuffer.writeBigUInt64LE(0n, 64);
    dataBuffer.writeUInt8(0, 72);
    dataBuffer.writeUInt8(1, 108);
    state_1.state.setAccount(ataAddress, {
        lamports: rent,
        data: [dataBuffer.toString("base64"), "base64"],
        executable: false,
        owner: TOKEN_PROGRAM_ID.toBase58(),
        rentEpoch: 0
    });
};
exports.handleAtaInstruction = handleAtaInstruction;
