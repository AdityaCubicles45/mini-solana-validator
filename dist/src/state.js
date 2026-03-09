"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.state = exports.State = void 0;
const web3_js_1 = require("@solana/web3.js");
class State {
    constructor() {
        this.accounts = new Map();
        this.slot = 0;
        this.blockHeight = 0;
        this.blockhashes = new Set();
        this.signatures = new Map();
        const defaultPrograms = [
            "11111111111111111111111111111111", // System Program
            "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", // Token Program
            "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL" // Associated Token Program
        ];
        for (const prog of defaultPrograms) {
            this.accounts.set(prog, {
                data: ["", "base64"],
                executable: true,
                lamports: 1,
                owner: "NativeLoader1111111111111111111111111111111",
                rentEpoch: 0
            });
        }
    }
    getAccount(pubkey) {
        return this.accounts.get(pubkey) || null;
    }
    setAccount(pubkey, accountInfo) {
        this.accounts.set(pubkey, accountInfo);
    }
    deleteAccount(pubkey) {
        this.accounts.delete(pubkey);
    }
    incrementSlot() {
        this.slot++;
        this.blockHeight++;
    }
    generateBlockhash() {
        const hash = web3_js_1.Keypair.generate().publicKey.toBase58();
        this.blockhashes.add(hash);
        return hash;
    }
    isValidBlockhash(hash) {
        return this.blockhashes.has(hash);
    }
    recordSignature(signature, err = null) {
        this.signatures.set(signature, {
            slot: this.slot,
            confirmations: null,
            err: err,
            confirmationStatus: "confirmed"
        });
    }
    getSignatureStatus(signature) {
        return this.signatures.get(signature) || null;
    }
}
exports.State = State;
exports.state = new State();
