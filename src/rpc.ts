import { state } from "./state";
import { processTransaction } from "./transaction";
import bs58 from "bs58";
import { PublicKey, Keypair } from "@solana/web3.js";

export const rpcError = (code: number, message: string) => ({
    error: { code, message }
});

export const handleRpc = (method: string, params: any[]): any => {
    switch (method) {
        case "getVersion":
            return { result: { "solana-core": "1.17.0", "feature-set": 1 } };

        case "getSlot":
            return { result: state.slot };

        case "getBlockHeight":
            return { result: state.blockHeight };

        case "getHealth":
            return { result: "ok" };

        case "getLatestBlockhash":
            return { result: { context: { slot: state.slot }, value: { blockhash: state.generateBlockhash(), lastValidBlockHeight: state.blockHeight + 300 } } };

        case "getBalance": {
            const pubkey = params[0];
            const account = state.getAccount(pubkey);
            return { result: { context: { slot: state.slot }, value: account ? account.lamports : 0 } };
        }

        case "getAccountInfo": {
            const pubkey = params[0];
            const account = state.getAccount(pubkey);
            return { result: { context: { slot: state.slot }, value: account } };
        }

        case "getMinimumBalanceForRentExemption": {
            const dataSize = params[0];
            return { result: (dataSize + 128) * 2 };
        }

        case "getTokenAccountBalance": {
            const pubkey = params[0];
            const account = state.getAccount(pubkey);
            if (!account || account.owner !== "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" || account.data[0] === "") {
                return rpcError(-32602, "Invalid token account");
            }

            const dataBuffer = Buffer.from(account.data[0], "base64");
            if (dataBuffer.length !== 165) {
                return rpcError(-32602, "Invalid token account data length");
            }

            const amountLE = dataBuffer.slice(64, 72);
            const amount = amountLE.readBigUInt64LE(0).toString();

            const mintPubkey = new PublicKey(dataBuffer.slice(0, 32)).toBase58();
            const mintAccount = state.getAccount(mintPubkey);
            let decimals = 0;
            if (mintAccount && mintAccount.data[0]) {
                const mintData = Buffer.from(mintAccount.data[0], "base64");
                if (mintData.length === 82) {
                    decimals = mintData.readUInt8(44);
                }
            }

            return { result: { context: { slot: state.slot }, value: { amount, decimals, uiAmount: Number(amount) / Math.pow(10, decimals) } } };
        }

        case "getTokenAccountsByOwner": {
            const [ownerBase58, filter] = params;
            const results = [];

            for (const [pubkey, account] of state.accounts.entries()) {
                if (account.owner === "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" && account.data[0]) {
                    const dataBuffer = Buffer.from(account.data[0], "base64");
                    if (dataBuffer.length === 165) {
                        const accountOwner = new PublicKey(dataBuffer.slice(32, 64)).toBase58();
                        if (accountOwner === ownerBase58) {
                            if (filter.mint) {
                                const mint = new PublicKey(dataBuffer.slice(0, 32)).toBase58();
                                if (mint === filter.mint) {
                                    results.push({ pubkey, account });
                                }
                            } else if (filter.programId) {
                                results.push({ pubkey, account });
                            }
                        }
                    }
                }
            }
            return { result: { context: { slot: state.slot }, value: results } };
        }

        case "requestAirdrop": {
            const [pubkey, lamports] = params;
            let account = state.getAccount(pubkey);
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
            state.setAccount(pubkey, account);
            state.incrementSlot();
            // Generate a mock signature
            const signature = bs58.encode(Keypair.generate().secretKey.slice(0, 64));
            state.recordSignature(signature);
            return { result: signature };
        }

        case "sendTransaction": {
            const encodedTx = params[0];
            try {
                const signature = processTransaction(encodedTx);
                return { result: signature };
            } catch (err: any) {
                return rpcError(-32003, err.message || "Transaction failed");
            }
        }

        case "getSignatureStatuses": {
            const signatures = params[0];
            const statuses = signatures.map((sig: string) => state.getSignatureStatus(sig));
            return { result: { context: { slot: state.slot }, value: statuses } };
        }

        default:
            return rpcError(-32601, "Method not found");
    }
};
