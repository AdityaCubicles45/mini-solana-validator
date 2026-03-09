"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processTransaction = void 0;
var web3_js_1 = require("@solana/web3.js");
var bs58 = require("bs58");
var tweetnacl_1 = require("tweetnacl");
var state_1 = require("./state");
var system_1 = require("./programs/system");
var token_1 = require("./programs/token");
var associatedToken_1 = require("./programs/associatedToken");
var processTransaction = function (encodedTx) {
    var _a;
    var txBuffer = Buffer.from(encodedTx, "base64");
    var tx;
    var messageBuffer;
    var signatures;
    try {
        tx = web3_js_1.Transaction.from(txBuffer);
        messageBuffer = tx.serializeMessage();
        signatures = tx.signatures.map(function (s) { return ({ publicKey: s.publicKey, signature: s.signature }); });
    }
    catch (e) {
        throw new Error("Invalid transaction formatting");
    }
    for (var _i = 0, signatures_1 = signatures; _i < signatures_1.length; _i++) {
        var sigRef = signatures_1[_i];
        if (!sigRef.signature || sigRef.signature.length === 0) {
            var isAllZeroes = true; // Handle missing signature edge case
            if (sigRef.signature) {
                for (var _b = 0, _c = sigRef.signature; _b < _c.length; _b++) {
                    var b = _c[_b];
                    if (b !== 0)
                        isAllZeroes = false;
                }
            }
            if (!sigRef.signature || isAllZeroes) {
                throw new Error("Missing signature");
            }
        }
        var isValid = tweetnacl_1.default.sign.detached.verify(new Uint8Array(messageBuffer), new Uint8Array(sigRef.signature), new Uint8Array(sigRef.publicKey.toBuffer()));
        if (!isValid) {
            throw new Error("Signature verification failed");
        }
    }
    var mainSignatureBuf = (_a = signatures[0]) === null || _a === void 0 ? void 0 : _a.signature;
    if (!mainSignatureBuf) {
        throw new Error("No signatures found");
    }
    var mainSignature = bs58.encode(mainSignatureBuf);
    try {
        if (!state_1.state.isValidBlockhash(tx.recentBlockhash || "")) {
            throw new Error("Blockhash not found or expired");
        }
        for (var i = 0; i < tx.instructions.length; i++) {
            var ix = tx.instructions[i];
            var programId = ix.programId.toBase58();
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
                throw new Error("Unsupported program: ".concat(programId));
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
