"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleRpc = exports.rpcError = void 0;
var state_1 = require("./state");
var transaction_1 = require("./transaction");
var bs58_1 = require("bs58");
var web3_js_1 = require("@solana/web3.js");
var rpcError = function (code, message) { return ({
    error: { code: code, message: message }
}); };
exports.rpcError = rpcError;
var handleRpc = function (method, params) {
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
            var pubkey = params[0];
            var account = state_1.state.getAccount(pubkey);
            return { result: { context: { slot: state_1.state.slot }, value: account ? account.lamports : 0 } };
        }
        case "getAccountInfo": {
            var pubkey = params[0];
            var account = state_1.state.getAccount(pubkey);
            return { result: { context: { slot: state_1.state.slot }, value: account } };
        }
        case "getMinimumBalanceForRentExemption": {
            var dataSize = params[0];
            return { result: (dataSize + 128) * 2 };
        }
        case "getTokenAccountBalance": {
            var pubkey = params[0];
            var account = state_1.state.getAccount(pubkey);
            if (!account || account.owner !== "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" || account.data[0] === "") {
                return (0, exports.rpcError)(-32602, "Invalid token account");
            }
            var dataBuffer = Buffer.from(account.data[0], "base64");
            if (dataBuffer.length !== 165) {
                return (0, exports.rpcError)(-32602, "Invalid token account data length");
            }
            var amountLE = dataBuffer.slice(64, 72);
            var amount = amountLE.readBigUInt64LE(0).toString();
            var mintPubkey = new web3_js_1.PublicKey(dataBuffer.slice(0, 32)).toBase58();
            var mintAccount = state_1.state.getAccount(mintPubkey);
            var decimals = 0;
            if (mintAccount && mintAccount.data[0]) {
                var mintData = Buffer.from(mintAccount.data[0], "base64");
                if (mintData.length === 82) {
                    decimals = mintData.readUInt8(44);
                }
            }
            return { result: { context: { slot: state_1.state.slot }, value: { amount: amount, decimals: decimals, uiAmount: Number(amount) / Math.pow(10, decimals) } } };
        }
        case "getTokenAccountsByOwner": {
            var ownerBase58 = params[0], filter = params[1];
            var results = [];
            for (var _i = 0, _a = state_1.state.accounts.entries(); _i < _a.length; _i++) {
                var _b = _a[_i], pubkey = _b[0], account = _b[1];
                if (account.owner === "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" && account.data[0]) {
                    var dataBuffer = Buffer.from(account.data[0], "base64");
                    if (dataBuffer.length === 165) {
                        var accountOwner = new web3_js_1.PublicKey(dataBuffer.slice(32, 64)).toBase58();
                        if (accountOwner === ownerBase58) {
                            if (filter.mint) {
                                var mint = new web3_js_1.PublicKey(dataBuffer.slice(0, 32)).toBase58();
                                if (mint === filter.mint) {
                                    results.push({ pubkey: pubkey, account: account });
                                }
                            }
                            else if (filter.programId) {
                                results.push({ pubkey: pubkey, account: account });
                            }
                        }
                    }
                }
            }
            return { result: { context: { slot: state_1.state.slot }, value: results } };
        }
        case "requestAirdrop": {
            var pubkey = params[0], lamports = params[1];
            var account = state_1.state.getAccount(pubkey);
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
            var signature = bs58_1.default.encode(Keypair.generate().secretKey.slice(0, 64));
            state_1.state.recordSignature(signature);
            return { result: signature };
        }
        case "sendTransaction": {
            var encodedTx = params[0];
            try {
                var signature = (0, transaction_1.processTransaction)(encodedTx);
                return { result: signature };
            }
            catch (err) {
                return (0, exports.rpcError)(-32003, err.message || "Transaction failed");
            }
        }
        case "getSignatureStatuses": {
            var signatures = params[0];
            var statuses = signatures.map(function (sig) { return state_1.state.getSignatureStatus(sig); });
            return { result: { context: { slot: state_1.state.slot }, value: statuses } };
        }
        default:
            return (0, exports.rpcError)(-32601, "Method not found");
    }
};
exports.handleRpc = handleRpc;
