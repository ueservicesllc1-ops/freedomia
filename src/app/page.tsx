import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { siteConfig } from "@/lib/config/site";

export default function Home() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-16">
      <main className="flex flex-1 flex-col items-start justify-center">
        <p className="mb-3 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs text-indigo-200">
          SaaS foundation ready
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-white md:text-5xl">
          {siteConfig.name}: base architecture for a multi-agent AI platform.
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-gray-300">
          Clean, scalable and production-ready starter focused on routing,
          reusable UI, modular structure and extensibility.
        </p>
        <div className="mt-8 flex items-center gap-3">
          <Link href="/dashboard">
            <Button>Open Dashboard</Button>
          </Link>
          <Link href="/chat">
            <Button variant="ghost">Go to Chat</Button>
          </Link>
        </div>
        <div className="mt-8 grid w-full gap-4 md:grid-cols-3">
          <Card>
            <p className="text-sm text-gray-400">Agents</p>
            <p className="mt-2 text-lg font-medium text-white">
              Role-focused AI workflows
            </p>
          </Card>
          <Card>
            <p className="text-sm text-gray-400">Routing</p>
            <p className="mt-2 text-lg font-medium text-white">
              Multi-model ready architecture
            </p>
          </Card>
          <Card>
            <p className="text-sm text-gray-400">Monetization</p>
            <p className="mt-2 text-lg font-medium text-white">
              Freemium and billing structure ready
            </p>
          </Card>
        </div>
      </main>
    </div>
  );
}
