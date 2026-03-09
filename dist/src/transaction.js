"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.processTransaction = void 0;
const web3_js_1 = require("@solana/web3.js");
const bs58 = __importStar(require("bs58"));
const tweetnacl_1 = __importDefault(require("tweetnacl"));
const state_1 = require("./state");
const system_1 = require("./programs/system");
const token_1 = require("./programs/token");
const associatedToken_1 = require("./programs/associatedToken");
const processTransaction = (encodedTx) => {
    const txBuffer = Buffer.from(encodedTx, "base64");
    let tx;
    let messageBuffer;
    let signatures;
    try {
        tx = web3_js_1.Transaction.from(txBuffer);
        messageBuffer = tx.serializeMessage();
        signatures = tx.signatures.map(s => ({ publicKey: s.publicKey, signature: s.signature }));
    }
    catch (e) {
        throw new Error("Invalid transaction formatting");
    }
    for (const sigRef of signatures) {
        if (!sigRef.signature || sigRef.signature.length === 0) {
            let isAllZeroes = true; // Handle missing signature edge case
            if (sigRef.signature) {
                for (const b of sigRef.signature)
                    if (b !== 0)
                        isAllZeroes = false;
            }
            if (!sigRef.signature || isAllZeroes) {
                throw new Error("Missing signature");
            }
        }
        const isValid = tweetnacl_1.default.sign.detached.verify(new Uint8Array(messageBuffer), new Uint8Array(sigRef.signature), new Uint8Array(sigRef.publicKey.toBuffer()));
        if (!isValid) {
            throw new Error("Signature verification failed");
        }
    }
    const mainSignatureBuf = signatures[0]?.signature;
    if (!mainSignatureBuf) {
        throw new Error("No signatures found");
    }
    const mainSignature = bs58.encode(mainSignatureBuf);
    try {
        if (!state_1.state.isValidBlockhash(tx.recentBlockhash || "")) {
            throw new Error("Blockhash not found or expired");
        }
        for (let i = 0; i < tx.instructions.length; i++) {
            const ix = tx.instructions[i];
            const programId = ix.programId.toBase58();
            if (programId === "11111111111111111111111111111111") {
                (0, system_1.handleSystemInstruction)(ix, tx);
            }
            else if (programId === "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA") {
                (0, token_1.handleTokenInstruction)(ix, tx);
            }
            else if (programId === "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL") {
                (0, associatedToken_1.handleAtaInstruction)(ix, tx);
            }
            else {
                throw new Error(`Unsupported program: ${programId}`);
            }
        }
        state_1.state.recordSignature(mainSignature);
        state_1.state.incrementSlot();
        return mainSignature;
    }
    catch (err) {
        state_1.state.recordSignature(mainSignature, err.message);
        throw err;
    }
};
exports.processTransaction = processTransaction;
