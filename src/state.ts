import { Keypair } from "@solana/web3.js";

export interface AccountInfo {
  data: string[]; // ["base64", "base64"]
  executable: boolean;
  lamports: number;
  owner: string; // base58
  rentEpoch: number;
}

export class State {
  accounts: Map<string, AccountInfo>;
  slot: number;
  blockHeight: number;
  blockhashes: Set<string>;
  signatures: Map<string, any>;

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

  getAccount(pubkey: string): AccountInfo | null {
    return this.accounts.get(pubkey) || null;
  }

  setAccount(pubkey: string, accountInfo: AccountInfo) {
    this.accounts.set(pubkey, accountInfo);
  }

  deleteAccount(pubkey: string) {
    this.accounts.delete(pubkey);
  }

  incrementSlot() {
    this.slot++;
    this.blockHeight++;
  }

  generateBlockhash(): string {
    const hash = Keypair.generate().publicKey.toBase58();
    this.blockhashes.add(hash);
    return hash;
  }

  isValidBlockhash(hash: string): boolean {
    return this.blockhashes.has(hash);
  }

  recordSignature(signature: string, err: any = null) {
    this.signatures.set(signature, {
      slot: this.slot,
      confirmations: null,
      err: err,
      confirmationStatus: "confirmed"
    });
  }

  getSignatureStatus(signature: string): any {
    return this.signatures.get(signature) || null;
  }
}

export const state = new State();
