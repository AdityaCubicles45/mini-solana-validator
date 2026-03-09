import { Transaction } from "@solana/web3.js";
import * as bs58 from "bs58";
import nacl from "tweetnacl";
import { state } from "./state";
import { handleSystemInstruction } from "./programs/system";
import { handleTokenInstruction } from "./programs/token";
import { handleAtaInstruction } from "./programs/associatedToken";

export const processTransaction = (encodedTx: string): string => {
    const txBuffer = Buffer.from(encodedTx, "base64");

    let tx: Transaction;
    let messageBuffer: Buffer;
    let signatures: Array<{ publicKey: any, signature: Buffer | null }>;

    try {
        tx = Transaction.from(txBuffer);
        messageBuffer = tx.serializeMessage();
        signatures = tx.signatures.map(s => ({ publicKey: s.publicKey, signature: s.signature }));
    } catch (e: any) {
        throw new Error("Invalid transaction formatting");
    }

    for (const sigRef of signatures) {
        if (!sigRef.signature || sigRef.signature.length === 0) {
            let isAllZeroes = true; // Handle missing signature edge case
            if (sigRef.signature) {
                for (const b of sigRef.signature) if (b !== 0) isAllZeroes = false;
            }
            if (!sigRef.signature || isAllZeroes) {
                throw new Error("Missing signature");
            }
        }

        const isValid = nacl.sign.detached.verify(
            new Uint8Array(messageBuffer),
            new Uint8Array(sigRef.signature),
            new Uint8Array(sigRef.publicKey.toBuffer())
        );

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
        if (!state.isValidBlockhash(tx.recentBlockhash || "")) {
            throw new Error("Blockhash not found or expired");
        }

        for (let i = 0; i < tx.instructions.length; i++) {
            const ix = tx.instructions[i];
            const programId = ix.programId.toBase58();

            if (programId === "11111111111111111111111111111111") {
                handleSystemInstruction(ix, tx);
            } else if (programId === "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA") {
                handleTokenInstruction(ix, tx);
            } else if (programId === "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL") {
                handleAtaInstruction(ix, tx);
            } else {
                throw new Error(`Unsupported program: ${programId}`);
            }
        }

        state.recordSignature(mainSignature);
        state.incrementSlot();

        return mainSignature;
    } catch (err: any) {
        state.recordSignature(mainSignature, err.message);
        throw err;
    }
};
