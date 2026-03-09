import { TransactionInstruction, Transaction, PublicKey } from "@solana/web3.js";
import { state } from "../state";

const TOKEN_PROGRAM_ID = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
const ATA_PROGRAM_ID = new PublicKey("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");

export const handleAtaInstruction = (ix: TransactionInstruction, tx: Transaction) => {
    const data = ix.data;

    if (ix.keys.length < 6) {
        throw new Error("ATA: missing accounts");
    }

    const payerMeta = ix.keys[0];
    const ataMeta = ix.keys[1];
    const ownerMeta = ix.keys[2];
    const mintMeta = ix.keys[3];

    const ataAddress = ataMeta.pubkey.toBase58();

    const [expectedAta] = PublicKey.findProgramAddressSync(
        [ownerMeta.pubkey.toBuffer(), TOKEN_PROGRAM_ID.toBuffer(), mintMeta.pubkey.toBuffer()],
        ATA_PROGRAM_ID
    );

    if (expectedAta.toBase58() !== ataAddress) {
        throw new Error("ATA: invalid associated token address");
    }

    const existingAta = state.getAccount(ataAddress);
    if (existingAta && (existingAta.lamports > 0 || existingAta.data[0].length > 0)) {
        throw new Error("ATA: account already exists");
    }

    const rent = (165 + 128) * 2;
    const payerAccount = state.getAccount(payerMeta.pubkey.toBase58());
    if (!payerAccount || payerAccount.lamports < rent) {
        throw new Error("ATA: insufficient funds for rent");
    }
    payerAccount.lamports -= rent;

    const dataBuffer = Buffer.alloc(165);
    mintMeta.pubkey.toBuffer().copy(dataBuffer, 0);
    ownerMeta.pubkey.toBuffer().copy(dataBuffer, 32);
    dataBuffer.writeBigUInt64LE(0n, 64);
    dataBuffer.writeUInt8(0, 72);
    dataBuffer.writeUInt8(1, 108);

    state.setAccount(ataAddress, {
        lamports: rent,
        data: [dataBuffer.toString("base64"), "base64"],
        executable: false,
        owner: TOKEN_PROGRAM_ID.toBase58(),
        rentEpoch: 0
    });
};
