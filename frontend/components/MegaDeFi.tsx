"use client";

import { useState } from "react";
import { useConnection, useWallet, useAnchorWallet } from "@solana/wallet-adapter-react";
import * as anchor from "@coral-xyz/anchor";
import idl from "../anchor/backend.json";

export default function MegaDeFi() {
  const { publicKey, sendTransaction } = useWallet();
  const { connection } = useConnection();
  const wallet = useAnchorWallet();
  
  const [mintAddress, setMintAddress] = useState<string>("");
  const [amount, setAmount] = useState<number>(1000);
  const [vaultAmount, setVaultAmount] = useState<number>(100);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const getProgram = () => {
    const provider = new anchor.AnchorProvider(connection, wallet as any, { commitment: "confirmed" });
    return new anchor.Program(idl as any, provider);
  };

  // --- 1. LAUNCH COIN ---
  const handleLaunchCoin = async () => {
    if (!publicKey || !wallet) return alert("Wallet Connect Karo!");
    setIsLoading(true);
    try {
      const program = getProgram();
      const mintKeypair = anchor.web3.Keypair.generate();
      const userAta = anchor.utils.token.associatedAddress({ mint: mintKeypair.publicKey, owner: publicKey });

      const transaction = await program.methods.launchCoin(new anchor.BN(amount)).accounts({
          mintAccount: mintKeypair.publicKey,
          userAta: userAta,
          user: publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
          tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
          associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
          rent: anchor.web3.SYSVAR_RENT_PUBKEY,
        }).transaction();

      transaction.feePayer = publicKey;
      transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
      transaction.sign(mintKeypair); 

      const signature = await sendTransaction(transaction, connection);
      
      // JADOO: Address khud ba khud neechay Vault wale dabbe mein chala jayega!
      setMintAddress(mintKeypair.publicKey.toBase58());
      alert(`Coins Launched! Signature: ${signature}`);
    } catch (error) { console.error(error); alert("Error in Launch!"); } 
    finally { setIsLoading(false); }
  };

  // --- VAULT HELPER ---
  const getVaultSetup = () => {
    const program = getProgram();
    const mintPubkey = new anchor.web3.PublicKey(mintAddress);
    const [vaultState] = anchor.web3.PublicKey.findProgramAddressSync([Buffer.from("vault"), mintPubkey.toBuffer()], program.programId);
    const [vaultAta] = anchor.web3.PublicKey.findProgramAddressSync([Buffer.from("vault_ata"), mintPubkey.toBuffer()], program.programId);
    const userAta = anchor.utils.token.associatedAddress({ mint: mintPubkey, owner: publicKey! });
    return { program, mintPubkey, vaultState, vaultAta, userAta };
  };

  // --- 2. INITIALIZE VAULT ---
  const handleInitVault = async () => {
    if (!publicKey || !mintAddress) return alert("Pehle Coin Launch Karo!");
    setIsLoading(true);
    try {
      const { program, mintPubkey, vaultState, vaultAta } = getVaultSetup();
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
    } catch (error) { console.error(error); alert("Vault pehle se bana hua hai!"); } 
    finally { setIsLoading(false); }
  };

  // --- 3. DEPOSIT ---
  const handleDeposit = async () => {
    if (!publicKey || !mintAddress) return;
    setIsLoading(true);
    try {
      const { program, mintPubkey, vaultState, vaultAta, userAta } = getVaultSetup();
      await program.methods.deposit(new anchor.BN(vaultAmount)).accounts({
        user: publicKey,
        userAta: userAta,
        vaultAta: vaultAta,
        vaultState: vaultState,
        mintAccount: mintPubkey,
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
      }).rpc();
      alert(`Deposited ${vaultAmount} Coins!`);
    } catch (error) { console.error(error); alert("Deposit Failed!"); } 
    finally { setIsLoading(false); }
  };

  // --- 4. WITHDRAW ---
  const handleWithdraw = async () => {
    if (!publicKey || !mintAddress) return;
    setIsLoading(true);
    try {
      const { program, mintPubkey, vaultState, vaultAta, userAta } = getVaultSetup();
      await program.methods.withdraw(new anchor.BN(vaultAmount)).accounts({
        user: publicKey,
        userAta: userAta,
        vaultAta: vaultAta,
        vaultState: vaultState,
        mintAccount: mintPubkey,
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
      }).rpc();
      alert(`Withdrew ${vaultAmount} Coins!`);
    } catch (error) { console.error(error); alert("Withdraw Failed!"); } 
    finally { setIsLoading(false); }
  };

  if (!publicKey) return <p className="text-center text-purple-400 mt-10">Please connect your wallet.</p>;

  return (
    <div className="w-full max-w-5xl mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
      
      {/* LEFT SIDE: LAUNCH COIN */}
      <div className="p-6 bg-gray-800 rounded-lg border border-gray-700">
        <h2 className="text-2xl font-bold mb-4 text-purple-400">🪙 1. Launch Coin</h2>
        <div className="mb-4 text-left">
          <label className="block text-gray-400 text-sm font-bold mb-2">Kitne Coins Chaapne Hain?</label>
          <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full p-3 bg-gray-900 text-white rounded border border-gray-600" />
        </div>
        <button onClick={handleLaunchCoin} disabled={isLoading} className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded mb-4">
          {isLoading ? "Processing..." : `Launch ${amount} Coins`}
        </button>
        {mintAddress && (
          <div className="p-3 bg-gray-900 border border-purple-500 rounded text-sm break-words">
            <span className="text-gray-400">Coin Address:</span> <br/>
            <span className="text-white font-mono">{mintAddress}</span>
          </div>
        )}
      </div>

      {/* RIGHT SIDE: THE VAULT */}
      <div className="p-6 bg-gray-800 rounded-lg border border-gray-700">
        <h2 className="text-2xl font-bold mb-4 text-green-400">🏦 2. The Vault (Staking)</h2>
        <div className="mb-4 text-left">
          <label className="block text-gray-400 text-sm font-bold mb-2">Coin Address (Auto-filled):</label>
          <input type="text" value={mintAddress} onChange={(e) => setMintAddress(e.target.value)} className="w-full p-3 bg-gray-900 text-white rounded border border-gray-600" />
        </div>
        <button onClick={handleInitVault} disabled={isLoading} className="w-full bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 rounded mb-6">
          {isLoading ? "Processing..." : "Step 1: Initialize Vault"}
        </button>
        <div className="mb-4 text-left">
          <label className="block text-gray-400 text-sm font-bold mb-2">Amount to Lock/Unlock:</label>
          <input type="number" value={vaultAmount} onChange={(e) => setVaultAmount(Number(e.target.value))} className="w-full p-3 bg-gray-900 text-white rounded border border-gray-600" />
        </div>
        <div className="flex gap-4">
          <button onClick={handleDeposit} disabled={isLoading} className="w-1/2 bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded">Step 2: Deposit</button>
          <button onClick={handleWithdraw} disabled={isLoading} className="w-1/2 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded">Step 3: Withdraw</button>
        </div>
      </div>

    </div>
  );
}