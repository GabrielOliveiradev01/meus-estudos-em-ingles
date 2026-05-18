import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const DEVICE_COOKIE = "english_app_device_id";
const DEVICE_SECRET_COOKIE = "english_app_device_secret";

function guestEmail(deviceId: string): string {
  const safe = deviceId.replace(/-/g, "");
  return `device.${safe}@mail.com`;
}

export async function POST() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !anonKey) {
    return NextResponse.json(
      { error: "Supabase não configurado no servidor." },
      { status: 503 },
    );
  }

  if (!serviceKey) {
    return NextResponse.json(
      {
        error: "missing_service_role",
        message:
          "Salve SUPABASE_SERVICE_ROLE_KEY no .env.local e reinicie o servidor (npm run dev).",
      },
      { status: 503 },
    );
  }

  const cookieStore = await cookies();
  let deviceId = cookieStore.get(DEVICE_COOKIE)?.value;
  let password = cookieStore.get(DEVICE_SECRET_COOKIE)?.value;

  if (!deviceId) {
    deviceId = crypto.randomUUID();
  }
  if (!password) {
    password = crypto.randomUUID() + crypto.randomUUID();
  }

  const email = guestEmail(deviceId);
  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const cookieMutations: {
    name: string;
    value: string;
    options?: Parameters<NextResponse["cookies"]["set"]>[2];
  }[] = [];

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookieMutations.push(...cookiesToSet);
      },
    },
  });

  let { data: signInData, error: signInError } =
    await supabase.auth.signInWithPassword({
      email,
      password,
    });

  if (signInError) {
    const { error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    const alreadyExists =
      createError?.message?.toLowerCase().includes("already") ?? false;

    if (createError && !alreadyExists) {
      return NextResponse.json(
        { error: createError.message },
        { status: 500 },
      );
    }

    ({ data: signInData, error: signInError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      }));
  }

  if (signInError || !signInData.session) {
    return NextResponse.json(
      { error: signInError?.message ?? "Falha ao iniciar sessão" },
      { status: 500 },
    );
  }

  const response = NextResponse.json({
    email,
    password,
    access_token: signInData.session.access_token,
    refresh_token: signInData.session.refresh_token,
  });

  for (const { name, value, options } of cookieMutations) {
    response.cookies.set(name, value, options);
  }

  response.cookies.set(DEVICE_COOKIE, deviceId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
  response.cookies.set(DEVICE_SECRET_COOKIE, password, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });

  return response;
}
