"use client";

import { useState } from "react";
import { useConnection, useWallet, useAnchorWallet } from "@solana/wallet-adapter-react";
import * as anchor from "@coral-xyz/anchor";
import idl from "../anchor/backend.json"; // IDL Import

export default function TokenTransfer() {
  const { publicKey } = useWallet();
  const { connection } = useConnection();
  const wallet = useAnchorWallet();
  
  const [mintAddress, setMintAddress] = useState<string>("");
  const [receiverAddress, setReceiverAddress] = useState<string>("");
  const [amount, setAmount] = useState<number>(100);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const handleTransfer = async () => {
    if (!publicKey || !wallet) return alert("Pehle Wallet Connect Karo!");
    if (!mintAddress || !receiverAddress) return alert("Mint aur Receiver ka address dalo!");
    
    setIsLoading(true);

    try {
      const provider = new anchor.AnchorProvider(connection, wallet as any, { commitment: "confirmed" });
      const program = new anchor.Program(idl as any, provider);

      // String addresses ko PublicKey object mein convert karna
      const mintPubkey = new anchor.web3.PublicKey(mintAddress);
      const receiverPubkey = new anchor.web3.PublicKey(receiverAddress);

      // 1. Tumhara apna Batwa (Sender ATA) dhoondhna
      const senderAta = anchor.utils.token.associatedAddress({
        mint: mintPubkey,
        owner: publicKey,
      });

      // 2. Dost ka Batwa (Receiver ATA) dhoondhna
      const receiverAta = anchor.utils.token.associatedAddress({
        mint: mintPubkey,
        owner: receiverPubkey,
      });

      // 3. Rust function ko call karna
      const signature = await program.methods
        .transferCoin(new anchor.BN(amount))
        .accounts({
          sender: publicKey,
          mintAccount: mintPubkey,
          senderAta: senderAta,
          receiver: receiverPubkey,
          receiverAta: receiverAta,
          systemProgram: anchor.web3.SystemProgram.programId,
          tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
          associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
          rent: anchor.web3.SYSVAR_RENT_PUBKEY,
        })
        .rpc(); // Anchor khud stamp aur signature lagayega

      alert(`Mubarak Ho! ${amount} Coins Bhej Diye Gaye!\nSignature: ${signature}`);
    } catch (error: any) {
      console.error(error);
      alert("Error aagaya! Check karo ke kya tumhare paas ye coins hain?");
    } finally {
      setIsLoading(false);
    }
  };

  if (!publicKey) return <p className="text-center text-green-400 mt-10">Please connect your wallet to transfer coins.</p>;

  return (
    <div className="mt-8 p-6 bg-gray-800 rounded-lg border border-gray-700 w-full max-w-md">
      <h2 className="text-2xl font-bold mb-4 text-green-400">💸 Send Coins</h2>
      <p className="text-gray-300 mb-6">Apne doston ko apni cryptocurrency bhejein!</p>
      
      <div className="mb-4 text-left">
        <label className="block text-gray-400 text-sm font-bold mb-2">Coin ka Address (Mint ID):</label>
        <input 
          type="text" 
          placeholder="Paste Mint Address here..."
          value={mintAddress} 
          onChange={(e) => setMintAddress(e.target.value)} 
          className="w-full p-3 bg-gray-900 text-white rounded border border-gray-600"
        />
      </div>

      <div className="mb-4 text-left">
        <label className="block text-gray-400 text-sm font-bold mb-2">Dost ka Wallet Address (Receiver):</label>
        <input 
          type="text" 
          placeholder="Paste Receiver Address here..."
          value={receiverAddress} 
          onChange={(e) => setReceiverAddress(e.target.value)} 
          className="w-full p-3 bg-gray-900 text-white rounded border border-gray-600"
        />
      </div>

      <div className="mb-6 text-left">
        <label className="block text-gray-400 text-sm font-bold mb-2">Kitne Coins Bhejne Hain?</label>
        <input 
          type="number" 
          value={amount} 
          onChange={(e) => setAmount(Number(e.target.value))} 
          className="w-full p-3 bg-gray-900 text-white rounded border border-gray-600"
        />
      </div>

      <button 
        onClick={handleTransfer}
        disabled={isLoading}
        className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg shadow-lg"
      >
        {isLoading ? "Sending..." : `Send ${amount} Coins!`}
      </button>
    </div>
  );
}