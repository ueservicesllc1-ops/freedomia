import { exec } from "node:child_process";
import { promisify } from "node:util";
import { NextResponse } from "next/server";

const execAsync = promisify(exec);

type Body = {
  command?: string;
};

export async function POST(request: Request) {
  if (process.env.TERMINAL_EXEC_ENABLED !== "true") {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Terminal execution is disabled. Set TERMINAL_EXEC_ENABLED=true locally (use with care).",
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

  const raw = body.command?.trim() ?? "";
  if (!raw || raw.length > 800) {
    return NextResponse.json({ ok: false, error: "Invalid command." }, { status: 400 });
  }

  if (/[\r\n]/.test(raw)) {
    return NextResponse.json({ ok: false, error: "Multiline commands are not allowed." }, { status: 400 });
  }

  const dangerous = /[;&|`$<>]/.test(raw);
  if (dangerous) {
    return NextResponse.json(
      { ok: false, error: "Characters ;, &, |, `, $, <, > are not allowed." },
      { status: 400 },
    );
  }

  const cwd = process.cwd();

  try {
    const { stdout, stderr } = await execAsync(raw, {
      cwd,
      timeout: 300_000,
      maxBuffer: 1024 * 1024,
      windowsHide: true,
      signal: request.signal,
    });
    return NextResponse.json({
      ok: true,
      stdout: stdout || "",
      stderr: stderr || "",
      cwd,
    });
  } catch (error) {
    const err = error as { stdout?: string; stderr?: string; code?: number; message?: string };
    return NextResponse.json({
      ok: true,
      stdout: err.stdout ?? "",
      stderr: err.stderr ?? err.message ?? String(error),
      exitCode: err.code,
      cwd,
    });
  }
}
