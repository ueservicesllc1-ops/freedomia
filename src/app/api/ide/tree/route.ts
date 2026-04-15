import { NextResponse } from "next/server";
import { getIdeTree } from "@/lib/server/ide/filesystem";
import type { IdeTreeResponse } from "@/types/ide";

export async function GET() {
  try {
    const data = await getIdeTree();
    const response: IdeTreeResponse = {
      ok: true,
      data,
      rootPath: "/",
    };
    return NextResponse.json(response);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to read tree";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500 },
    );
  }
}
