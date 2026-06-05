import { Program, AnchorProvider } from "@coral-xyz/anchor";
import { Connection } from "@solana/web3.js";
import idl from "./backend.json";

const connection = new Connection("http://127.0.0.1:8899", "confirmed");
const provider = new AnchorProvider(connection, {} as any, { commitment: "confirmed" });

// FIXED: Ye 'program' object poori app mein use hoga backend se baat karne ke liye
export const program = new Program(idl as any, provider);