import { NextResponse } from "next/server";
import { writeIdeFile } from "@/lib/server/ide/filesystem";

type Body = {
  path?: string;
  content?: string;
};

export async function POST(request: Request) {
  if (process.env.IDE_FILE_WRITE_ENABLED !== "true") {
    return NextResponse.json(
      {
        ok: false,
        error: "File write is disabled. Set IDE_FILE_WRITE_ENABLED=true in .env.local (local dev only).",
      },
      { status: 403 },
    );
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const filePath = body.path?.trim();
  if (!filePath) {
    return NextResponse.json({ ok: false, error: "path is required." }, { status: 400 });
  }

  const content = body.content ?? "";

  try {
    await writeIdeFile(filePath, content);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Write failed";
    return NextResponse.json({ ok: false, error: message }, { status: 422 });
  }
}
