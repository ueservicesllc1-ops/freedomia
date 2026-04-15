import { NextResponse } from "next/server";
import { mockAgents } from "@/mocks/agents";

export async function GET() {
  return NextResponse.json({
    data: mockAgents,
  });
}
