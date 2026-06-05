"use client";

import { useState } from "react";
import { useConnection, useWallet, useAnchorWallet } from "@solana/wallet-adapter-react";
import * as anchor from "@coral-xyz/anchor";
import idl from "../anchor/backend.json";

export default function TokenVault() {
  const { publicKey, sendTransaction } = useWallet();
  const { connection } = useConnection();
  const wallet = useAnchorWallet();
  
  const [mintAddress, setMintAddress] = useState<string>("");
  const [amount, setAmount] = useState<number>(10);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const getSetup = () => {
    const provider = new anchor.AnchorProvider(connection, wallet as any, { commitment: "confirmed" });
    const program = new anchor.Program(idl as any, provider);
    const mintPubkey = new anchor.web3.PublicKey(mintAddress);
    
    const [vaultState] = anchor.web3.PublicKey.findProgramAddressSync([Buffer.from("vault"), mintPubkey.toBuffer()], program.programId);
    const [vaultAta] = anchor.web3.PublicKey.findProgramAddressSync([Buffer.from("vault_ata"), mintPubkey.toBuffer()], program.programId);
    const userAta = anchor.utils.token.associatedAddress({ mint: mintPubkey, owner: publicKey! });

    return { program, mintPubkey, vaultState, vaultAta, userAta };
  };

  // 1. INITIALIZE VAULT
  const handleInitialize = async () => {
    if (!publicKey || !mintAddress) return alert("Wallet aur Mint Address zaroori hai!");
    setIsLoading(true);
    try {
      const { program, mintPubkey, vaultState, vaultAta } = getSetup();
      await program.methods.initializeVault().accounts({
        user: publicKey,
        mintAccount: mintPubkey,
        vaultState: vaultState,
        vaultAta: vaultAta,
        systemProgram: anchor.web3.SystemProgram.programId,
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
      }).rpc();
      alert("Vault Initialized Successfully!");
    } catch (error: any) { console.error(error); alert("Error! Shayad Vault pehle se bana hua hai."); } 
    finally { setIsLoading(false); }
  };

  // 2. DEPOSIT
  const handleDeposit = async () => {
    if (!publicKey || !mintAddress) return;
    setIsLoading(true);
    try {
      const { program, mintPubkey, vaultAta, userAta } = getSetup();
      await program.methods.deposit(new anchor.BN(amount)).accounts({
        user: publicKey,
        userAta: userAta,
        vaultAta: vaultAta,
        mintAccount: mintPubkey,
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
      }).rpc();
      alert(`Deposited ${amount} Coins into Vault!`);
    } catch (error: any) { console.error(error); alert("Deposit Failed!"); } 
    finally { setIsLoading(false); }
  };

  // 3. WITHDRAW
  const handleWithdraw = async () => {
    if (!publicKey || !mintAddress) return;
    setIsLoading(true);
    try {
      const { program, mintPubkey, vaultState, vaultAta, userAta } = getSetup();
      await program.methods.withdraw(new anchor.BN(amount)).accounts({
        user: publicKey,
        userAta: userAta,
        vaultAta: vaultAta,
        vaultState: vaultState,
        mintAccount: mintPubkey,
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
      }).rpc();
      alert(`Withdrew ${amount} Coins from Vault!`);
    } catch (error: any) { console.error(error); alert("Withdraw Failed!"); } 
    finally { setIsLoading(false); }
  };

  if (!publicKey) return <p className="text-center text-blue-400 mt-10">Please connect your wallet.</p>;

  return (
    <div className="mt-8 p-6 bg-gray-800 rounded-lg border border-gray-700 w-full max-w-lg text-center">
      <h2 className="text-2xl font-bold mb-4 text-blue-400">🏦 The Token Vault (Staking)</h2>
      <p className="text-gray-300 mb-6">Apne coins ko Smart Contract mein Lock aur Unlock karein!</p>
      
      <div className="mb-4 text-left">
        <label className="block text-gray-400 text-sm font-bold mb-2">Coin ka Address (Mint ID):</label>
        <input type="text" value={mintAddress} onChange={(e) => setMintAddress(e.target.value)} className="w-full p-3 bg-gray-900 text-white rounded border border-gray-600" />
      </div>

      <button onClick={handleInitialize} disabled={isLoading} className="w-full bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 rounded mb-6">
        {isLoading ? "Processing..." : "1. Initialize Vault"}
      </button>

      <div className="mb-4 text-left">
        <label className="block text-gray-400 text-sm font-bold mb-2">Amount (Deposit / Withdraw):</label>
        <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full p-3 bg-gray-900 text-white rounded border border-gray-600" />
      </div>

      <div className="flex gap-4">
        <button onClick={handleDeposit} disabled={isLoading} className="w-1/2 bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded">
          2. Deposit
        </button>
        <button onClick={handleWithdraw} disabled={isLoading} className="w-1/2 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded">
          3. Withdraw
        </button>
      </div>
    </div>
  );
}