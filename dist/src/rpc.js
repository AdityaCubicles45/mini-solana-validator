"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleRpc = exports.rpcError = void 0;
const state_1 = require("./state");
const transaction_1 = require("./transaction");
const bs58_1 = __importDefault(require("bs58"));
const web3_js_1 = require("@solana/web3.js");
const rpcError = (code, message) => ({
    error: { code, message }
});
exports.rpcError = rpcError;
const handleRpc = (method, params) => {
    switch (method) {
        case "getVersion":
            return { result: { "solana-core": "1.17.0", "feature-set": 1 } };
        case "getSlot":
            return { result: state_1.state.slot };
        case "getBlockHeight":
            return { result: state_1.state.blockHeight };
        case "getHealth":
            return { result: "ok" };
        case "getLatestBlockhash":
            return { result: { context: { slot: state_1.state.slot }, value: { blockhash: state_1.state.generateBlockhash(), lastValidBlockHeight: state_1.state.blockHeight + 300 } } };
        case "getBalance": {
            const pubkey = params[0];
            const account = state_1.state.getAccount(pubkey);
            return { result: { context: { slot: state_1.state.slot }, value: account ? account.lamports : 0 } };
        }
        case "getAccountInfo": {
            const pubkey = params[0];
            const account = state_1.state.getAccount(pubkey);
            return { result: { context: { slot: state_1.state.slot }, value: account } };
        }
        case "getMinimumBalanceForRentExemption": {
            const dataSize = params[0];
            return { result: (dataSize + 128) * 2 };
        }
        case "getTokenAccountBalance": {
            const pubkey = params[0];
            const account = state_1.state.getAccount(pubkey);
            if (!account || account.owner !== "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" || account.data[0] === "") {
                return (0, exports.rpcError)(-32602, "Invalid token account");
            }
            const dataBuffer = Buffer.from(account.data[0], "base64");
            if (dataBuffer.length !== 165) {
                return (0, exports.rpcError)(-32602, "Invalid token account data length");
            }
            const amountLE = dataBuffer.slice(64, 72);
            const amount = amountLE.readBigUInt64LE(0).toString();
            const mintPubkey = new web3_js_1.PublicKey(dataBuffer.slice(0, 32)).toBase58();
            const mintAccount = state_1.state.getAccount(mintPubkey);
            let decimals = 0;
            if (mintAccount && mintAccount.data[0]) {
                const mintData = Buffer.from(mintAccount.data[0], "base64");
                if (mintData.length === 82) {
                    decimals = mintData.readUInt8(44);
                }
            }
            return { result: { context: { slot: state_1.state.slot }, value: { amount, decimals, uiAmount: Number(amount) / Math.pow(10, decimals) } } };
        }
        case "getTokenAccountsByOwner": {
            const [ownerBase58, filter] = params;
            const results = [];
            for (const [pubkey, account] of state_1.state.accounts.entries()) {
                if (account.owner === "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" && account.data[0]) {
                    const dataBuffer = Buffer.from(account.data[0], "base64");
                    if (dataBuffer.length === 165) {
                        const accountOwner = new web3_js_1.PublicKey(dataBuffer.slice(32, 64)).toBase58();
                        if (accountOwner === ownerBase58) {
                            if (filter.mint) {
                                const mint = new web3_js_1.PublicKey(dataBuffer.slice(0, 32)).toBase58();
                                if (mint === filter.mint) {
                                    results.push({ pubkey, account });
                                }
                            }
                            else if (filter.programId) {
                                results.push({ pubkey, account });
                            }
                        }
                    }
                }
            }
            return { result: { context: { slot: state_1.state.slot }, value: results } };
        }
        case "requestAirdrop": {
            const [pubkey, lamports] = params;
            let account = state_1.state.getAccount(pubkey);
            if (!account) {
                account = {
                    data: ["", "base64"],
                    executable: false,
                    lamports: 0,
                    owner: "11111111111111111111111111111111",
                    rentEpoch: 0
                };
            }
            account.lamports += lamports;
            state_1.state.setAccount(pubkey, account);
            state_1.state.incrementSlot();
            // Generate a mock signature
            const signature = bs58_1.default.encode(web3_js_1.Keypair.generate().secretKey.slice(0, 64));
            state_1.state.recordSignature(signature);
            return { result: signature };
        }
        case "sendTransaction": {
            const encodedTx = params[0];
            try {
                const signature = (0, transaction_1.processTransaction)(encodedTx);
                return { result: signature };
            }
            catch (err) {
                return (0, exports.rpcError)(-32003, err.message || "Transaction failed");
            }
        }
        case "getSignatureStatuses": {
            const signatures = params[0];
            const statuses = signatures.map((sig) => state_1.state.getSignatureStatus(sig));
            return { result: { context: { slot: state_1.state.slot }, value: statuses } };
        }
        default:
            return (0, exports.rpcError)(-32601, "Method not found");
    }
};
exports.handleRpc = handleRpc;
