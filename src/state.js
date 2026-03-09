"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.state = exports.State = void 0;
var web3_js_1 = require("@solana/web3.js");
var State = /** @class */ (function () {
    function State() {
        this.accounts = new Map();
        this.slot = 0;
        this.blockHeight = 0;
        this.blockhashes = new Set();
        this.signatures = new Map();
        var defaultPrograms = [
            "11111111111111111111111111111111", // System Program
            "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", // Token Program
            "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL" // Associated Token Program
        ];
        for (var _i = 0, defaultPrograms_1 = defaultPrograms; _i < defaultPrograms_1.length; _i++) {
            var prog = defaultPrograms_1[_i];
            this.accounts.set(prog, {
                data: ["", "base64"],
                executable: true,
                lamports: 1,
                owner: "NativeLoader1111111111111111111111111111111",
                rentEpoch: 0
            });
        }
    }
    State.prototype.getAccount = function (pubkey) {
        return this.accounts.get(pubkey) || null;
    };
    State.prototype.setAccount = function (pubkey, accountInfo) {
        this.accounts.set(pubkey, accountInfo);
    };
    State.prototype.deleteAccount = function (pubkey) {
        this.accounts.delete(pubkey);
    };
    State.prototype.incrementSlot = function () {
        this.slot++;
        this.blockHeight++;
    };
    State.prototype.generateBlockhash = function () {
        var hash = web3_js_1.Keypair.generate().publicKey.toBase58();
        this.blockhashes.add(hash);
        return hash;
    };
    State.prototype.isValidBlockhash = function (hash) {
        return this.blockhashes.has(hash);
    };
    State.prototype.recordSignature = function (signature, err) {
        if (err === void 0) { err = null; }
        this.signatures.set(signature, {
            slot: this.slot,
            confirmations: null,
            err: err,
            confirmationStatus: "confirmed"
        });
    };
    State.prototype.getSignatureStatus = function (signature) {
        return this.signatures.get(signature) || null;
    };
    return State;
}());
exports.State = State;
exports.state = new State();
