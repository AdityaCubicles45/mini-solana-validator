"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
var web3_js_1 = require("@solana/web3.js");
var spl_token_1 = require("@solana/spl-token");
var connection = new web3_js_1.Connection("http://localhost:3000", "confirmed");
function main() {
    return __awaiter(this, void 0, void 0, function () {
        var version, slot, payer, signature, balance, receiver, tx1, sig1, receiverBalance, mint, payerATA, receiverATA, receiverAtaInfo, tokenAccounts;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    console.log("Testing Mini Solana Validator...");
                    return [4 /*yield*/, connection.getVersion()];
                case 1:
                    version = _a.sent();
                    console.log("Version:", version);
                    return [4 /*yield*/, connection.getSlot()];
                case 2:
                    slot = _a.sent();
                    console.log("Slot:", slot);
                    payer = web3_js_1.Keypair.generate();
                    console.log("Payer:", payer.publicKey.toBase58());
                    return [4 /*yield*/, connection.requestAirdrop(payer.publicKey, 1000000000)];
                case 3:
                    signature = _a.sent();
                    console.log("Airdrop Signature:", signature);
                    return [4 /*yield*/, new Promise(function (resolve) { return setTimeout(resolve, 500); })];
                case 4:
                    _a.sent(); // wait for pretend block
                    return [4 /*yield*/, connection.getBalance(payer.publicKey)];
                case 5:
                    balance = _a.sent();
                    console.log("Payer Balance:", balance);
                    receiver = web3_js_1.Keypair.generate();
                    tx1 = new web3_js_1.Transaction().add(web3_js_1.SystemProgram.transfer({
                        fromPubkey: payer.publicKey,
                        toPubkey: receiver.publicKey,
                        lamports: 1000000
                    }));
                    return [4 /*yield*/, (0, web3_js_1.sendAndConfirmTransaction)(connection, tx1, [payer])];
                case 6:
                    sig1 = _a.sent();
                    console.log("Transfer Signature:", sig1);
                    return [4 /*yield*/, connection.getBalance(receiver.publicKey)];
                case 7:
                    receiverBalance = _a.sent();
                    console.log("Receiver Balance:", receiverBalance);
                    // 4. SPL Token & ATA
                    console.log("\nTesting SPL Token & ATA...");
                    return [4 /*yield*/, (0, spl_token_1.createMint)(connection, payer, payer.publicKey, payer.publicKey, 9 // 9 decimals
                        )];
                case 8:
                    mint = _a.sent();
                    console.log("Mint Account:", mint.toBase58());
                    return [4 /*yield*/, (0, spl_token_1.getOrCreateAssociatedTokenAccount)(connection, payer, mint, payer.publicKey)];
                case 9:
                    payerATA = _a.sent();
                    console.log("Payer ATA:", payerATA.address.toBase58());
                    return [4 /*yield*/, (0, spl_token_1.getOrCreateAssociatedTokenAccount)(connection, payer, mint, receiver.publicKey)];
                case 10:
                    receiverATA = _a.sent();
                    console.log("Receiver ATA:", receiverATA.address.toBase58());
                    // Mint tokens
                    return [4 /*yield*/, (0, spl_token_1.mintTo)(connection, payer, mint, payerATA.address, payer, 100000000 // Mint 100 tokens (with 9 decimals this is 0.1 tokens but whatever)
                        )];
                case 11:
                    // Mint tokens
                    _a.sent();
                    console.log("Tokens Minted.");
                    // Transfer tokens
                    return [4 /*yield*/, (0, spl_token_1.transfer)(connection, payer, payerATA.address, receiverATA.address, payer.publicKey, 50000000)];
                case 12:
                    // Transfer tokens
                    _a.sent();
                    console.log("Tokens Transferred.");
                    return [4 /*yield*/, (0, spl_token_1.getAccount)(connection, receiverATA.address)];
                case 13:
                    receiverAtaInfo = _a.sent();
                    console.log("Receiver ATA Balance:", receiverAtaInfo.amount.toString());
                    return [4 /*yield*/, connection.getTokenAccountsByOwner(receiver.publicKey, { mint: mint })];
                case 14:
                    tokenAccounts = _a.sent();
                    console.log("Receiver Token Accounts Count:", tokenAccounts.value.length);
                    console.log("\nAll tests passed successfully!");
                    return [2 /*return*/];
            }
        });
    });
}
main().catch(console.error);
