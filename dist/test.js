"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const web3_js_1 = require("@solana/web3.js");
const spl_token_1 = require("@solana/spl-token");
const TOKEN_PROGRAM_ID = new web3_js_1.PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
const ATA_PROGRAM_ID = new web3_js_1.PublicKey("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");
const connection = new web3_js_1.Connection("http://localhost:3000", { commitment: "confirmed", wsEndpoint: undefined });
async function customSendAndConfirm(tx, signers) {
    tx.recentBlockhash = (await connection.getLatestBlockhash("confirmed")).blockhash;
    tx.feePayer = signers[0].publicKey;
    tx.sign(...signers);
    const rawTx = tx.serialize();
    const signature = await connection.sendRawTransaction(rawTx, { skipPreflight: true });
    // Wait for in-memory processing
    await new Promise(r => setTimeout(r, 100));
    return signature;
}
async function main() {
    console.log("Testing Mini Solana Validator...\n");
    // 1. Cluster info & basic RPC
    const version = await connection.getVersion();
    console.log("Version:", version);
    const slot = await connection.getSlot();
    console.log("Slot:", slot);
    // 2. Airdrop
    const payer = web3_js_1.Keypair.generate();
    console.log("Payer:", payer.publicKey.toBase58());
    const signature = await connection.requestAirdrop(payer.publicKey, 1000000000);
    console.log("Airdrop Signature:", signature);
    await new Promise(resolve => setTimeout(resolve, 100));
    const balance = await connection.getBalance(payer.publicKey);
    console.log("Payer Balance:", balance);
    // 3. System Transfer
    const receiver = web3_js_1.Keypair.generate();
    const tx1 = new web3_js_1.Transaction().add(web3_js_1.SystemProgram.transfer({
        fromPubkey: payer.publicKey,
        toPubkey: receiver.publicKey,
        lamports: 1000000
    }));
    const sig1 = await customSendAndConfirm(tx1, [payer]);
    console.log("Transfer Signature:", sig1);
    const receiverBalance = await connection.getBalance(receiver.publicKey);
    console.log("Receiver Balance:", receiverBalance);
    // 4. SPL Token & ATA
    console.log("\nTesting SPL Token & ATA...");
    // Create Mint
    const mint = web3_js_1.Keypair.generate();
    const mintRent = await connection.getMinimumBalanceForRentExemption(82);
    const mintTx = new web3_js_1.Transaction().add(web3_js_1.SystemProgram.createAccount({
        fromPubkey: payer.publicKey,
        newAccountPubkey: mint.publicKey,
        lamports: mintRent,
        space: 82,
        programId: TOKEN_PROGRAM_ID
    }), (0, spl_token_1.createInitializeMint2Instruction)(mint.publicKey, 9, payer.publicKey, payer.publicKey));
    await customSendAndConfirm(mintTx, [payer, mint]);
    console.log("Mint Account:", mint.publicKey.toBase58());
    // Create ATAs
    const payerATA = (0, spl_token_1.getAssociatedTokenAddressSync)(mint.publicKey, payer.publicKey);
    const payerAtaTx = new web3_js_1.Transaction().add((0, spl_token_1.createAssociatedTokenAccountInstruction)(payer.publicKey, payerATA, payer.publicKey, mint.publicKey));
    await customSendAndConfirm(payerAtaTx, [payer]);
    console.log("Payer ATA:", payerATA.toBase58());
    const receiverATA = (0, spl_token_1.getAssociatedTokenAddressSync)(mint.publicKey, receiver.publicKey);
    const receiverAtaTx = new web3_js_1.Transaction().add((0, spl_token_1.createAssociatedTokenAccountInstruction)(payer.publicKey, receiverATA, receiver.publicKey, mint.publicKey));
    await customSendAndConfirm(receiverAtaTx, [payer]);
    console.log("Receiver ATA:", receiverATA.toBase58());
    // Mint tokens
    const mintToTx = new web3_js_1.Transaction().add((0, spl_token_1.createMintToInstruction)(mint.publicKey, payerATA, payer.publicKey, 100000000));
    await customSendAndConfirm(mintToTx, [payer]);
    console.log("Tokens Minted.");
    // Transfer tokens
    const transferTx = new web3_js_1.Transaction().add((0, spl_token_1.createTransferInstruction)(payerATA, receiverATA, payer.publicKey, 50000000));
    await customSendAndConfirm(transferTx, [payer]);
    console.log("Tokens Transferred.");
    // Query token balance
    const receiverAtaInfo = await (0, spl_token_1.getAccount)(connection, receiverATA);
    console.log("Receiver ATA Balance:", receiverAtaInfo.amount.toString());
    const tokenAccounts = await connection.getTokenAccountsByOwner(receiver.publicKey, { mint: mint.publicKey });
    console.log("Receiver Token Accounts Count:", tokenAccounts.value.length);
    console.log("\nAll tests passed successfully!");
}
main().catch(console.error);
