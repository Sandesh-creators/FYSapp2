import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getApiUser,
  unauthorized,
  badRequest,
  ok,
  forbidden,
} from "@/lib/api-auth";
import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { randomUUID } from "crypto";

// GET /api/credentials — list credentials for the user (or all for admin)
export async function GET(req: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const url = new URL(req.url);
  const status = url.searchParams.get("status"); // admin filter

  if (user.role === "ADMIN") {
    const where = status ? { status } : {};
    const credentials = await prisma.credential.findMany({
      where,
      include: {
        professional: {
          select: { id: true, name: true, email: true, specialties: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ credentials });
  }

  if (user.role !== "PROFESSIONAL") return forbidden();

  const credentials = await prisma.credential.findMany({
    where: { professionalId: user.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ credentials });
}

// POST /api/credentials — submit a credential (multipart/form-data)
//   fields: type (LICENSE|CERTIFICATION), title, specialty, file
export async function POST(req: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();
  if (user.role !== "PROFESSIONAL") {
    return forbidden("Only professionals can submit credentials.");
  }

  const form = await req.formData();
  const type = String(form.get("type") ?? "");
  const title = String(form.get("title") ?? "").trim();
  const specialty = String(form.get("specialty") ?? "").trim();
  const file = form.get("file");

  if (!["LICENSE", "CERTIFICATION"].includes(type)) {
    return badRequest("Invalid credential type.");
  }
  if (!title || !specialty) {
    return badRequest("Title and specialty are required.");
  }
  if (!(file instanceof File)) {
    return badRequest("A file is required.");
  }
  if (file.size > 10 * 1024 * 1024) {
    return badRequest("File must be under 10MB.");
  }

  // Persist to public/uploads/credentials
  const dir = path.join(process.cwd(), "public", "uploads", "credentials");
  if (!existsSync(dir)) await mkdir(dir, { recursive: true });

  const ext = path.extname(file.name) || "";
  const filename = `${user.id}-${randomUUID()}${ext}`;
  const fullPath = path.join(dir, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(fullPath, buffer);
  const filePath = `/uploads/credentials/${filename}`;

  const credential = await prisma.credential.create({
    data: {
      professionalId: user.id,
      type,
      title,
      specialty,
      filePath,
      status: "PENDING",
    },
  });

  return ok({ credential });
}
