import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const name = String(body.name ?? "").trim();
    const phone = String(body.phone ?? "").trim() || null;
    const role = body.role === "PROFESSIONAL" ? "PROFESSIONAL" : "CUSTOMER";

    if (!email || !password || !name) {
      return NextResponse.json(
        { error: "Name, email, and password are required." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with that email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        phone,
        role,
        ...(role === "CUSTOMER"
          ? {
              streetAddress: body.streetAddress || null,
              city: body.city || null,
              state: body.state || null,
              zipCode: body.zipCode || null,
            }
          : {
              verificationStatus: "PENDING",
              specialties: body.specialties || null,
            }),
      },
      select: { id: true, role: true },
    });

    return NextResponse.json({ ok: true, id: user.id, role: user.role });
  } catch (err) {
    console.error("[register]", err);
    return NextResponse.json(
      { error: "Could not create account." },
      { status: 500 }
    );
  }
}
