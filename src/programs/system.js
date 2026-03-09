"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleSystemInstruction = void 0;
var state_1 = require("../state");
var bs58_1 = require("bs58");
var handleSystemInstruction = function (ix, tx) {
    var data = ix.data;
    if (data.length < 4) {
        throw new Error("SystemProgram: instruction data too small");
    }
    var discriminator = data.readUInt32LE(0);
    if (discriminator === 0) {
        if (data.length !== 52) {
            throw new Error("SystemProgram: invalid CreateAccount data length");
        }
        var lamports = Number(data.readBigUInt64LE(4));
        var space = Number(data.readBigUInt64LE(12));
        var ownerBuffer = data.slice(20, 52);
        var payerMeta = ix.keys[0];
        var newAccountMeta = ix.keys[1];
        if (!payerMeta || !payerMeta.isSigner) {
            throw new Error("SystemProgram: payer must sign");
        }
        if (!newAccountMeta || !newAccountMeta.isSigner) {
            throw new Error("SystemProgram: new account must sign");
        }
        var payerPubkey = payerMeta.pubkey.toBase58();
        var newAccountPubkey = newAccountMeta.pubkey.toBase58();
        var payerAccount = state_1.state.getAccount(payerPubkey);
        if (!payerAccount || payerAccount.lamports < lamports) {
            throw new Error("SystemProgram: insufficient funds for CreateAccount");
        }
        var existingNewAccount = state_1.state.getAccount(newAccountPubkey);
        if (existingNewAccount && (existingNewAccount.lamports > 0 || existingNewAccount.data[0].length > 0)) {
            throw new Error("SystemProgram: account already exists");
        }
        payerAccount.lamports -= lamports;
        var newAccountStringData = "";
        if (space > 0) {
            newAccountStringData = Buffer.alloc(space).toString("base64");
        }
        state_1.state.setAccount(newAccountPubkey, {
            lamports: lamports,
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
        var lamports = Number(data.readBigUInt64LE(4));
        var fromMeta = ix.keys[0];
        var toMeta = ix.keys[1];
        if (!fromMeta || !fromMeta.isSigner) {
            throw new Error("SystemProgram: from account must sign");
        }
        var fromPubkey = fromMeta.pubkey.toBase58();
        var toPubkey = toMeta.pubkey.toBase58();
        var fromAccount = state_1.state.getAccount(fromPubkey);
        if (!fromAccount || fromAccount.lamports < lamports) {
            throw new Error("SystemProgram: insufficient funds for Transfer");
        }
        var toAccount = state_1.state.getAccount(toPubkey);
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
        throw new Error("SystemProgram: unsupported instruction ".concat(discriminator));
    }
};
exports.handleSystemInstruction = handleSystemInstruction;
