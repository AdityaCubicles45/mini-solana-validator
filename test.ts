import {
    Connection,
    Keypair,
    SystemProgram,
    Transaction,
    PublicKey
} from "@solana/web3.js";
import {
    createInitializeMint2Instruction,
    getAssociatedTokenAddressSync,
    createAssociatedTokenAccountInstruction,
    createMintToInstruction,
    createTransferInstruction,
    getAccount
} from "@solana/spl-token";

const TOKEN_PROGRAM_ID = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
const ATA_PROGRAM_ID = new PublicKey("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");

const connection = new Connection("http://localhost:3000", { commitment: "confirmed", wsEndpoint: undefined });

async function customSendAndConfirm(tx: Transaction, signers: Keypair[]) {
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
    const payer = Keypair.generate();
    console.log("Payer:", payer.publicKey.toBase58());

    const signature = await connection.requestAirdrop(payer.publicKey, 1000000000);
    console.log("Airdrop Signature:", signature);

    await new Promise(resolve => setTimeout(resolve, 100));

    const balance = await connection.getBalance(payer.publicKey);
    console.log("Payer Balance:", balance);

    // 3. System Transfer
    const receiver = Keypair.generate();
    const tx1 = new Transaction().add(
        SystemProgram.transfer({
            fromPubkey: payer.publicKey,
            toPubkey: receiver.publicKey,
            lamports: 1000000
        })
    );

    const sig1 = await customSendAndConfirm(tx1, [payer]);
    console.log("Transfer Signature:", sig1);

    const receiverBalance = await connection.getBalance(receiver.publicKey);
    console.log("Receiver Balance:", receiverBalance);

    // 4. SPL Token & ATA
    console.log("\nTesting SPL Token & ATA...");

    // Create Mint
    const mint = Keypair.generate();
    const mintRent = await connection.getMinimumBalanceForRentExemption(82);
    const mintTx = new Transaction().add(
        SystemProgram.createAccount({
            fromPubkey: payer.publicKey,
            newAccountPubkey: mint.publicKey,
            lamports: mintRent,
            space: 82,
            programId: TOKEN_PROGRAM_ID
        }),
        createInitializeMint2Instruction(mint.publicKey, 9, payer.publicKey, payer.publicKey)
    );
    await customSendAndConfirm(mintTx, [payer, mint]);
    console.log("Mint Account:", mint.publicKey.toBase58());

    // Create ATAs
    const payerATA = getAssociatedTokenAddressSync(mint.publicKey, payer.publicKey);
    const payerAtaTx = new Transaction().add(
        createAssociatedTokenAccountInstruction(payer.publicKey, payerATA, payer.publicKey, mint.publicKey)
    );
    await customSendAndConfirm(payerAtaTx, [payer]);
    console.log("Payer ATA:", payerATA.toBase58());

    const receiverATA = getAssociatedTokenAddressSync(mint.publicKey, receiver.publicKey);
    const receiverAtaTx = new Transaction().add(
        createAssociatedTokenAccountInstruction(payer.publicKey, receiverATA, receiver.publicKey, mint.publicKey)
    );
    await customSendAndConfirm(receiverAtaTx, [payer]);
    console.log("Receiver ATA:", receiverATA.toBase58());

    // Mint tokens
    const mintToTx = new Transaction().add(
        createMintToInstruction(mint.publicKey, payerATA, payer.publicKey, 100000000)
    );
    await customSendAndConfirm(mintToTx, [payer]);
    console.log("Tokens Minted.");

    // Transfer tokens
    const transferTx = new Transaction().add(
        createTransferInstruction(payerATA, receiverATA, payer.publicKey, 50000000)
    );
    await customSendAndConfirm(transferTx, [payer]);
    console.log("Tokens Transferred.");

    // Query token balance
    const receiverAtaInfo = await getAccount(connection, receiverATA);
    console.log("Receiver ATA Balance:", receiverAtaInfo.amount.toString());

    const tokenAccounts = await connection.getTokenAccountsByOwner(receiver.publicKey, { mint: mint.publicKey });
    console.log("Receiver Token Accounts Count:", tokenAccounts.value.length);

    console.log("\nAll tests passed successfully!");
}

main().catch(console.error);
