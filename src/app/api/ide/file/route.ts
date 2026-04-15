import { NextResponse } from "next/server";
import { readIdeFile } from "@/lib/server/ide/filesystem";
import type { IdeFileResponse } from "@/types/ide";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const filePath = searchParams.get("path");

  if (!filePath) {
    return NextResponse.json({ ok: false, error: "Missing path" }, { status: 400 });
  }

  try {
    const content = await readIdeFile(filePath);
    const response: IdeFileResponse = {
      ok: true,
      data: {
        path: filePath,
        content,
      },
    };
    return NextResponse.json(response);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to read file";
    return NextResponse.json({ ok: false, error: message }, { status: 422 });
  }
}
