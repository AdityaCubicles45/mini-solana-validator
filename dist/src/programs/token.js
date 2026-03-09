"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleTokenInstruction = void 0;
const state_1 = require("../state");
const handleTokenInstruction = (ix, tx) => {
    const data = ix.data;
    if (data.length < 1) {
        throw new Error("TokenProgram: missing instruction discriminator");
    }
    const discriminator = data[0];
    switch (discriminator) {
        case 20: { // InitializeMint2
            if (data.length !== 67)
                throw new Error("TokenProgram: invalid InitializeMint2 data");
            const decimals = data[1];
            const mintAuthority = data.slice(2, 34);
            const hasFreezeAuth = data[34];
            const freezeAuthority = data.slice(35, 67);
            const mintMeta = ix.keys[0];
            const mintPubkey = mintMeta.pubkey.toBase58();
            const mintAccount = state_1.state.getAccount(mintPubkey);
            if (!mintAccount || mintAccount.data[0] === "") {
                throw new Error("TokenProgram: mint account not found/allocated");
            }
            let dataBuffer = Buffer.from(mintAccount.data[0], "base64");
            if (dataBuffer.length !== 82)
                throw new Error("TokenProgram: invalid mint space");
            const isInitialized = dataBuffer[45];
            if (isInitialized)
                throw new Error("TokenProgram: mint already initialized");
            dataBuffer.writeUInt32LE(1, 0);
            mintAuthority.copy(dataBuffer, 4);
            dataBuffer.writeBigUInt64LE(0n, 36);
            dataBuffer.writeUInt8(decimals, 44);
            dataBuffer.writeUInt8(1, 45);
            if (hasFreezeAuth) {
                dataBuffer.writeUInt32LE(1, 46);
                freezeAuthority.copy(dataBuffer, 50);
            }
            else {
                dataBuffer.writeUInt32LE(0, 46);
            }
            mintAccount.data[0] = dataBuffer.toString("base64");
            break;
        }
        case 18: { // InitializeAccount3
            if (data.length !== 33)
                throw new Error("TokenProgram: invalid InitializeAccount3 data");
            const owner = data.slice(1, 33);
            const tokenAccountMeta = ix.keys[0];
            const mintMeta = ix.keys[1];
            const accountPubkey = tokenAccountMeta.pubkey.toBase58();
            const tokenAccount = state_1.state.getAccount(accountPubkey);
            if (!tokenAccount)
                throw new Error("TokenProgram: token account not found");
            let dataBuffer = Buffer.from(tokenAccount.data[0], "base64");
            if (dataBuffer.length !== 165)
                throw new Error("TokenProgram: invalid token account space");
            const stateVal = dataBuffer[108];
            if (stateVal !== 0)
                throw new Error("TokenProgram: account already initialized");
            mintMeta.pubkey.toBuffer().copy(dataBuffer, 0);
            owner.copy(dataBuffer, 32);
            dataBuffer.writeBigUInt64LE(0n, 64);
            dataBuffer.writeUInt8(1, 108);
            tokenAccount.data[0] = dataBuffer.toString("base64");
            break;
        }
        case 7: { // MintTo
            if (data.length !== 9)
                throw new Error("TokenProgram: invalid MintTo data");
            const amount = data.readBigUInt64LE(1);
            const mintMeta = ix.keys[0];
            const destMeta = ix.keys[1];
            const authorityMeta = ix.keys[2];
            if (!authorityMeta.isSigner)
                throw new Error("TokenProgram: mint authority must sign");
            const mintAccount = state_1.state.getAccount(mintMeta.pubkey.toBase58());
            const destAccount = state_1.state.getAccount(destMeta.pubkey.toBase58());
            if (!mintAccount || !destAccount)
                throw new Error("TokenProgram: invalid accounts");
            let mintBuffer = Buffer.from(mintAccount.data[0], "base64");
            let destBuffer = Buffer.from(destAccount.data[0], "base64");
            const authOption = mintBuffer.readUInt32LE(0);
            if (authOption === 0)
                throw new Error("TokenProgram: minting is disabled");
            const expectedAuth = mintBuffer.slice(4, 36);
            if (!expectedAuth.equals(authorityMeta.pubkey.toBuffer())) {
                throw new Error("TokenProgram: invalid mint authority");
            }
            const supply = mintBuffer.readBigUInt64LE(36);
            mintBuffer.writeBigUInt64LE(supply + amount, 36);
            const destAmount = destBuffer.readBigUInt64LE(64);
            destBuffer.writeBigUInt64LE(destAmount + amount, 64);
            mintAccount.data[0] = mintBuffer.toString("base64");
            destAccount.data[0] = destBuffer.toString("base64");
            break;
        }
        case 3: // Transfer
        case 12: { // TransferChecked
            let amount;
            let decimals;
            if (discriminator === 3) {
                if (data.length !== 9)
                    throw new Error("TokenProgram: invalid Transfer data");
                amount = data.readBigUInt64LE(1);
            }
            else {
                if (data.length !== 10)
                    throw new Error("TokenProgram: invalid TransferChecked data");
                amount = data.readBigUInt64LE(1);
                decimals = data[9];
            }
            const sourceMeta = ix.keys[0];
            const destMeta = discriminator === 3 ? ix.keys[1] : ix.keys[2];
            const ownerMeta = discriminator === 3 ? ix.keys[2] : ix.keys[3];
            if (!ownerMeta.isSigner)
                throw new Error("TokenProgram: owner must sign");
            const sourceAccount = state_1.state.getAccount(sourceMeta.pubkey.toBase58());
            const destAccount = state_1.state.getAccount(destMeta.pubkey.toBase58());
            if (!sourceAccount || !destAccount)
                throw new Error("TokenProgram: invalid accounts");
            if (discriminator === 12) {
                const mintMeta = ix.keys[1];
                const mintAccount = state_1.state.getAccount(mintMeta.pubkey.toBase58());
                if (!mintAccount)
                    throw new Error("TokenProgram: mint not found");
                const mintBuffer = Buffer.from(mintAccount.data[0], "base64");
                const mintDecimals = mintBuffer[44];
                if (mintDecimals !== decimals) {
                    throw new Error("TokenProgram: decimals mismatch");
                }
            }
            let sourceBuffer = Buffer.from(sourceAccount.data[0], "base64");
            let destBuffer = Buffer.from(destAccount.data[0], "base64");
            const sourceOwner = sourceBuffer.slice(32, 64);
            if (!sourceOwner.equals(ownerMeta.pubkey.toBuffer())) {
                throw new Error("TokenProgram: invalid owner");
            }
            const sourceAmount = sourceBuffer.readBigUInt64LE(64);
            if (sourceAmount < amount)
                throw new Error("TokenProgram: insufficient funds");
            const destAmount = destBuffer.readBigUInt64LE(64);
            sourceBuffer.writeBigUInt64LE(sourceAmount - amount, 64);
            destBuffer.writeBigUInt64LE(destAmount + amount, 64);
            sourceAccount.data[0] = sourceBuffer.toString("base64");
            destAccount.data[0] = destBuffer.toString("base64");
            break;
        }
        case 8: { // Burn
            if (data.length !== 9)
                throw new Error("TokenProgram: invalid Burn data");
            const amount = data.readBigUInt64LE(1);
            const sourceMeta = ix.keys[0];
            const mintMeta = ix.keys[1];
            const ownerMeta = ix.keys[2];
            if (!ownerMeta.isSigner)
                throw new Error("TokenProgram: owner must sign");
            const sourceAccount = state_1.state.getAccount(sourceMeta.pubkey.toBase58());
            const mintAccount = state_1.state.getAccount(mintMeta.pubkey.toBase58());
            if (!sourceAccount || !mintAccount)
                throw new Error("TokenProgram: invalid accounts");
            let sourceBuffer = Buffer.from(sourceAccount.data[0], "base64");
            let mintBuffer = Buffer.from(mintAccount.data[0], "base64");
            const sourceOwner = sourceBuffer.slice(32, 64);
            if (!sourceOwner.equals(ownerMeta.pubkey.toBuffer())) {
                throw new Error("TokenProgram: invalid owner");
            }
            const sourceAmount = sourceBuffer.readBigUInt64LE(64);
            if (sourceAmount < amount)
                throw new Error("TokenProgram: insufficient funds");
            const supply = mintBuffer.readBigUInt64LE(36);
            sourceBuffer.writeBigUInt64LE(sourceAmount - amount, 64);
            mintBuffer.writeBigUInt64LE(supply - amount, 36);
            sourceAccount.data[0] = sourceBuffer.toString("base64");
            mintAccount.data[0] = mintBuffer.toString("base64");
            break;
        }
        case 9: { // CloseAccount
            const sourceMeta = ix.keys[0];
            const destMeta = ix.keys[1];
            const ownerMeta = ix.keys[2];
            if (!ownerMeta.isSigner)
                throw new Error("TokenProgram: owner must sign");
            const sourceAccount = state_1.state.getAccount(sourceMeta.pubkey.toBase58());
            const destAccount = state_1.state.getAccount(destMeta.pubkey.toBase58());
            if (!sourceAccount || !destAccount)
                throw new Error("TokenProgram: invalid accounts");
            let sourceBuffer = Buffer.from(sourceAccount.data[0], "base64");
            const sourceOwner = sourceBuffer.slice(32, 64);
            if (!sourceOwner.equals(ownerMeta.pubkey.toBuffer())) {
                throw new Error("TokenProgram: invalid owner for close");
            }
            const sourceAmount = sourceBuffer.readBigUInt64LE(64);
            if (sourceAmount > 0n)
                throw new Error("TokenProgram: non-zero balance");
            destAccount.lamports += sourceAccount.lamports;
            state_1.state.deleteAccount(sourceMeta.pubkey.toBase58());
            break;
        }
        default:
            throw new Error(`TokenProgram: unsupported instruction ${discriminator}`);
    }
};
exports.handleTokenInstruction = handleTokenInstruction;
