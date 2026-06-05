"use client";
import dynamic from "next/dynamic";
import MegaDeFi from "../components/MegaDeFi";

const WalletMultiButtonDynamic = dynamic(
  async () => (await import("@solana/wallet-adapter-react-ui")).WalletMultiButton,
  { ssr: false }
);

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center p-10 bg-gray-900 text-white">
      <h1 className="text-4xl font-bold mb-8 text-purple-400">Mega DeFi: Launch & Stake</h1>
      <WalletMultiButtonDynamic />
      <MegaDeFi />
    </main>
  );
}