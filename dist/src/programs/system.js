"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleSystemInstruction = void 0;
const state_1 = require("../state");
const bs58_1 = __importDefault(require("bs58"));
const handleSystemInstruction = (ix, tx) => {
    const data = ix.data;
    if (data.length < 4) {
        throw new Error("SystemProgram: instruction data too small");
    }
    const discriminator = data.readUInt32LE(0);
    if (discriminator === 0) {
        if (data.length !== 52) {
            throw new Error("SystemProgram: invalid CreateAccount data length");
        }
        const lamports = Number(data.readBigUInt64LE(4));
        const space = Number(data.readBigUInt64LE(12));
        const ownerBuffer = data.slice(20, 52);
        const payerMeta = ix.keys[0];
        const newAccountMeta = ix.keys[1];
        if (!payerMeta || !payerMeta.isSigner) {
            throw new Error("SystemProgram: payer must sign");
        }
        if (!newAccountMeta || !newAccountMeta.isSigner) {
            throw new Error("SystemProgram: new account must sign");
        }
        const payerPubkey = payerMeta.pubkey.toBase58();
        const newAccountPubkey = newAccountMeta.pubkey.toBase58();
        const payerAccount = state_1.state.getAccount(payerPubkey);
        if (!payerAccount || payerAccount.lamports < lamports) {
            throw new Error("SystemProgram: insufficient funds for CreateAccount");
        }
        const existingNewAccount = state_1.state.getAccount(newAccountPubkey);
        if (existingNewAccount && (existingNewAccount.lamports > 0 || existingNewAccount.data[0].length > 0)) {
            throw new Error("SystemProgram: account already exists");
        }
        payerAccount.lamports -= lamports;
        let newAccountStringData = "";
        if (space > 0) {
            newAccountStringData = Buffer.alloc(space).toString("base64");
        }
        state_1.state.setAccount(newAccountPubkey, {
            lamports,
            data: [newAccountStringData, "base64"],
            executable: false,
            owner: bs58_1.default.encode(ownerBuffer),
            rentEpoch: 0
        });
    }
    else if (discriminator === 2) {
        if (data.length !== 12) {
            throw new Error("SystemProgram: invalid Transfer data length");
        }
        const lamports = Number(data.readBigUInt64LE(4));
        const fromMeta = ix.keys[0];
        const toMeta = ix.keys[1];
        if (!fromMeta || !fromMeta.isSigner) {
            throw new Error("SystemProgram: from account must sign");
        }
        const fromPubkey = fromMeta.pubkey.toBase58();
        const toPubkey = toMeta.pubkey.toBase58();
        const fromAccount = state_1.state.getAccount(fromPubkey);
        if (!fromAccount || fromAccount.lamports < lamports) {
            throw new Error("SystemProgram: insufficient funds for Transfer");
        }
        let toAccount = state_1.state.getAccount(toPubkey);
        if (!toAccount) {
            toAccount = {
                lamports: 0,
                data: ["", "base64"],
                executable: false,
                owner: "11111111111111111111111111111111",
                rentEpoch: 0
            };
            state_1.state.setAccount(toPubkey, toAccount);
        }
        fromAccount.lamports -= lamports;
        toAccount.lamports += lamports;
    }
    else {
        throw new Error(`SystemProgram: unsupported instruction ${discriminator}`);
    }
};
exports.handleSystemInstruction = handleSystemInstruction;
