"use client";

import { useState, useEffect } from "react";
import { useConnection, useWallet, useAnchorWallet } from "@solana/wallet-adapter-react";
import * as anchor from "@coral-xyz/anchor";
// NAYA: Hum IDL direct import kar rahe hain taake Asli Wallet use kar sakein
import idl from "../anchor/backend.json"; 

export default function CrudMaster() {
  const { publicKey } = useWallet();
  const { connection } = useConnection();
  const wallet = useAnchorWallet(); // Ye user ka ASLI wallet hai
  
  const [name, setName] = useState("");
  const [allProfiles, setAllProfiles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // --- HELPER: ASLI WALLET WALA PROGRAM ---
  const getProgramAndPda = () => {
    // Yahan hum Dummy ki jagah Asli 'wallet' pass kar rahe hain
    const provider = new anchor.AnchorProvider(connection, wallet as any, { commitment: "confirmed" });
    const program = new anchor.Program(idl as any, provider);
    const [pda] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("profile"), publicKey!.toBuffer()],
      program.programId
    );
    return { program, pda };
  };

  // --- FETCH ALL PROFILES ---
  const fetchProfiles = async () => {
    setIsLoading(true);
    try {
      // Read karne ke liye dummy wallet theek hai
      const provider = new anchor.AnchorProvider(connection, {} as any, { commitment: "confirmed" });
      const program = new anchor.Program(idl as any, provider);
      
      const data = await program.account.userProfile.all();
      setAllProfiles(data);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfiles();
  }, [wallet]);

  // --- CREATE ---
  const handleCreate = async () => {
    if (!publicKey || !wallet) return alert("Wallet Connect Karo!");
    try {
      const { program, pda } = getProgramAndPda();
      await program.methods.createProfile(name).accounts({
        userProfile: pda,
        user: publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      }).rpc();
      alert("Profile Created!");
      fetchProfiles();
    } catch (error: any) { alert(error.message); }
  };

  // --- UPDATE ---
  const handleUpdate = async () => {
    if (!publicKey || !wallet) return alert("Wallet Connect Karo!");
    try {
      const { program, pda } = getProgramAndPda();
      await program.methods.updateProfile(name).accounts({
        userProfile: pda,
        authority: publicKey,
      }).rpc();
      alert("Profile Updated!");
      fetchProfiles();
    } catch (error: any) { alert(error.message); }
  };

  // --- DELETE ---
  const handleDelete = async () => {
    if (!publicKey || !wallet) return alert("Wallet Connect Karo!");
    try {
      const { program, pda } = getProgramAndPda();
      await program.methods.deleteProfile().accounts({
        userProfile: pda,
        authority: publicKey,
      }).rpc();
      alert("Profile Deleted! Rent Refunded.");
      fetchProfiles();
    } catch (error: any) { alert(error.message); }
  };

  if (!publicKey) return <p className="text-center text-yellow-400 mt-10">Please connect your wallet to use the CRUD Master.</p>;

  return (
    <div className="w-full max-w-4xl mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
      
      {/* LEFT SIDE: CONTROLS */}
      <div className="p-6 bg-gray-800 rounded-lg border border-gray-700">
        <h2 className="text-2xl font-bold mb-6 text-white">⚙️ Control Panel</h2>
        <input 
          type="text" 
          placeholder="Apna Naam Likho..." 
          value={name} 
          onChange={(e) => setName(e.target.value)} 
          className="w-full p-3 mb-4 bg-gray-900 text-white rounded border border-gray-600"
        />
        <div className="flex flex-col gap-3">
          <button onClick={handleCreate} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded">Create Profile</button>
          <button onClick={handleUpdate} className="bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-2 rounded">Update Profile</button>
          <button onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded">Delete Profile</button>
        </div>
      </div>

      {/* RIGHT SIDE: GLOBAL DATABASE */}
      <div className="p-6 bg-gray-800 rounded-lg border border-gray-700">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-teal-400">🌍 Global Database</h2>
          <button onClick={fetchProfiles} className="bg-teal-600 hover:bg-teal-700 text-white px-3 py-1 rounded text-sm">{isLoading ? "Loading..." : "Refresh"}</button>
        </div>
        
        <div className="flex flex-col gap-3 max-h-96 overflow-y-auto">
          {allProfiles.length === 0 ? <p className="text-gray-400">Database khali hai.</p> : null}
          {allProfiles.map((profile, i) => (
            <div key={i} className="p-3 bg-gray-900 rounded border border-teal-500">
              <h3 className="text-lg font-bold text-white">👤 {profile.account.name}</h3>
              <p className="text-xs text-gray-500 mt-1">Wallet: {profile.account.authority.toBase58()}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}