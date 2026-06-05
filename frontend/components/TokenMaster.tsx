"use client";

import { useState } from "react";
import { useConnection, useWallet, useAnchorWallet } from "@solana/wallet-adapter-react";
import * as anchor from "@coral-xyz/anchor";
import idl from "../anchor/backend.json";

export default function TokenMaster() {
  const { publicKey, sendTransaction } = useWallet();
  const { connection } = useConnection();
  const wallet = useAnchorWallet();
  
  // NAYA: Dono amounts ke liye alag alag states bana di hain
  const [launchAmount, setLaunchAmount] = useState<number>(1000);
  const [transferAmount, setTransferAmount] = useState<number>(100);
  
  const [mintAddress, setMintAddress] = useState<string>("");
  const [receiverAddress, setReceiverAddress] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // --- 1. LAUNCH COIN ---
  const handleLaunchCoin = async () => {
    if (!publicKey || !wallet) return alert("Wallet Connect Karo!");
    setIsLoading(true);
    try {
      const provider = new anchor.AnchorProvider(connection, wallet as any, { commitment: "confirmed" });
      const program = new anchor.Program(idl as any, provider);

      const mintKeypair = anchor.web3.Keypair.generate();
      const userAta = anchor.utils.token.associatedAddress({ mint: mintKeypair.publicKey, owner: publicKey });

      const transaction = await program.methods.launchCoin(new anchor.BN(launchAmount)).accounts({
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
      
      setMintAddress(mintKeypair.publicKey.toBase58());
      alert(`Coins Launched! Signature: ${signature}`);
    } catch (error) { console.error(error); alert("Error in Launch!"); } 
    finally { setIsLoading(false); }
  };

  // --- 2. TRANSFER COIN ---
  const handleTransfer = async () => {
    if (!publicKey || !wallet) return alert("Wallet Connect Karo!");
    if (!mintAddress || !receiverAddress) return alert("Mint aur Receiver dalo!");
    setIsLoading(true);
    try {
      const provider = new anchor.AnchorProvider(connection, wallet as any, { commitment: "confirmed" });
      const program = new anchor.Program(idl as any, provider);

      const mintPubkey = new anchor.web3.PublicKey(mintAddress);
      const receiverPubkey = new anchor.web3.PublicKey(receiverAddress);

      const senderAta = anchor.utils.token.associatedAddress({ mint: mintPubkey, owner: publicKey });
      const receiverAta = anchor.utils.token.associatedAddress({ mint: mintPubkey, owner: receiverPubkey });

      const signature = await program.methods.transferCoin(new anchor.BN(transferAmount)).accounts({
          sender: publicKey,
          mintAccount: mintPubkey,
          senderAta: senderAta,
          receiver: receiverPubkey,
          receiverAta: receiverAta,
          systemProgram: anchor.web3.SystemProgram.programId,
          tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
          associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
          rent: anchor.web3.SYSVAR_RENT_PUBKEY,
        }).rpc(); 

      alert(`Coins Transferred! Signature: ${signature}`);
    } catch (error) { console.error(error); alert("Error in Transfer!"); } 
    finally { setIsLoading(false); }
  };

  if (!publicKey) return <p className="text-center text-purple-400 mt-10">Please connect your wallet.</p>;

  return (
    <div className="w-full max-w-5xl mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
      
      {/* LEFT SIDE: LAUNCH COIN */}
      <div className="p-6 bg-gray-800 rounded-lg border border-gray-700">
        <h2 className="text-2xl font-bold mb-4 text-purple-400">🪙 1. Launch Coin</h2>
        
        {/* NAYA: Clear Label for Launch Amount */}
        <div className="mb-4 text-left">
          <label className="block text-gray-400 text-sm font-bold mb-2">Kitne Coins Chaapne Hain?</label>
          <input 
            type="number" 
            value={launchAmount} 
            onChange={(e) => setLaunchAmount(Number(e.target.value))} 
            className="w-full p-3 bg-gray-900 text-white rounded border border-gray-600" 
          />
        </div>

        <button onClick={handleLaunchCoin} disabled={isLoading} className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded">
          {isLoading ? "Processing..." : `Launch ${launchAmount} Coins`}
        </button>

        {/* NAYA: Mint Address Display */}
        {mintAddress && (
          <div className="mt-4 p-3 bg-gray-900 border border-purple-500 rounded text-sm break-words">
            <span className="text-gray-400">Mint Address:</span> <br/>
            <span className="text-white font-mono">{mintAddress}</span>
          </div>
        )}
      </div>

      {/* RIGHT SIDE: TRANSFER COIN */}
      <div className="p-6 bg-gray-800 rounded-lg border border-gray-700">
        <h2 className="text-2xl font-bold mb-4 text-green-400">💸 2. Transfer Coin</h2>
        
        <div className="mb-4 text-left">
          <label className="block text-gray-400 text-sm font-bold mb-2">Coin ka Address (Mint ID):</label>
          <input type="text" placeholder="Paste Mint Address here..." value={mintAddress} onChange={(e) => setMintAddress(e.target.value)} className="w-full p-3 bg-gray-900 text-white rounded border border-gray-600" />
        </div>

        <div className="mb-4 text-left">
          <label className="block text-gray-400 text-sm font-bold mb-2">Dost ka Wallet Address (Receiver):</label>
          <input type="text" placeholder="Paste Receiver Address here..." value={receiverAddress} onChange={(e) => setReceiverAddress(e.target.value)} className="w-full p-3 bg-gray-900 text-white rounded border border-gray-600" />
        </div>

        {/* NAYA: Clear Label for Transfer Amount */}
        <div className="mb-6 text-left">
          <label className="block text-gray-400 text-sm font-bold mb-2">Kitne Coins Bhejne Hain?</label>
          <input 
            type="number" 
            value={transferAmount} 
            onChange={(e) => setTransferAmount(Number(e.target.value))} 
            className="w-full p-3 bg-gray-900 text-white rounded border border-gray-600" 
          />
        </div>

        <button onClick={handleTransfer} disabled={isLoading} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded">
          {isLoading ? "Processing..." : `Send ${transferAmount} Coins`}
        </button>
      </div>

    </div>
  );
}