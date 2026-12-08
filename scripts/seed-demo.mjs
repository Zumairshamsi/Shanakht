// Seeds a demo Supabase user with enrolled reference samples.
// Usage: npm run seed:demo [-- --force]
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const IMAGE_MIME = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const AUDIO_MIME = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".webm": "audio/webm",
};

const MIME_EXT = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/mp4": "m4a",
  "audio/ogg": "ogg",
  "audio/webm": "webm",
};

async function loadEnvFile(file) {
  try {
    const text = await readFile(file, "utf8");
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      const [, key, rawValue] = match;
      if (process.env[key]) continue;
      let value = rawValue.trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      process.env[key] = value;
    }
  } catch {
    // File is optional.
  }
}

function requireEnv(key) {
  const value = process.env[key]?.trim();
  if (!value) {
    console.error(`Missing ${key}. Add it to .env.local first.`);
    process.exit(1);
  }
  return value;
}

async function findUserByEmail(admin, email) {
  const target = email.toLowerCase();
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw error;
    const found = data.users.find(
      (user) => user.email?.toLowerCase() === target,
    );
    if (found) return found;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function ensureDemoUser(admin, email, password, name) {
  const existing = await findUserByEmail(admin, email);
  if (existing) return { user: existing, created: false };

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  if (error) throw error;
  return { user: data.user, created: true };
}

async function collectSampleFiles(directory) {
  const files = [];
  let entries = [];
  try {
    entries = await readdir(directory);
  } catch {
    return files;
  }

  for (const name of entries.sort()) {
    const ext = path.extname(name).toLowerCase();
    const imageMime = IMAGE_MIME[ext];
    const audioMime = AUDIO_MIME[ext];
    if (!imageMime && !audioMime) continue;
    files.push({
      name,
      fullPath: path.join(directory, name),
      type: imageMime ? "image" : "audio",
      mime: imageMime ?? audioMime,
    });
  }
  return files;
}

async function main() {
  await loadEnvFile(".env.local");
  await loadEnvFile(".env");

  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
  const bucket = process.env.SUPABASE_SAMPLES_BUCKET?.trim() || "samples";
  const email = process.env.DEMO_EMAIL?.trim() || "demo@humanorai.local";
  const password = process.env.DEMO_PASSWORD?.trim() || "DemoPass123!";
  const name = process.env.DEMO_NAME?.trim() || "Demo User";
  const force = process.argv.includes("--force");

  const admin = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { user, created } = await ensureDemoUser(admin, email, password, name);
  console.log(`${created ? "Created" : "Found"} demo user ${email}`);

  const { error: profileError } = await admin
    .from("profiles")
    .upsert({ id: user.id, email, display_name: name }, { onConflict: "id" });
  if (profileError) throw profileError;

  const { data: existingRows, error: readError } = await admin
    .from("samples")
    .select("storage_path")
    .eq("user_id", user.id);
  if (readError) throw readError;

  if (force && existingRows?.length) {
    await admin.storage
      .from(bucket)
      .remove(existingRows.map((row) => row.storage_path));
    const { error: deleteError } = await admin
      .from("samples")
      .delete()
      .eq("user_id", user.id);
    if (deleteError) throw deleteError;
    console.log("Cleared existing samples (--force).");
  } else if (existingRows?.length) {
    console.log(
      `Demo user already has ${existingRows.length} sample(s); skipping uploads. Use --force to reseed.`,
    );
    printFooter(email, password, existingRows.length);
    return;
  }

  const directory = path.join(process.cwd(), "public", "samples", "me");
  const files = await collectSampleFiles(directory);
  if (files.length === 0) {
    console.warn(
      `No reference media found in ${directory}. Add a few photos/audio files and re-run.`,
    );
    printFooter(email, password, 0);
    return;
  }

  let uploaded = 0;
  for (const file of files) {
    const buffer = await readFile(file.fullPath);
    const extension = MIME_EXT[file.mime] ?? "bin";
    const storagePath = `${user.id}/${file.type}/${randomUUID()}.${extension}`;

    const { error: uploadError } = await admin.storage
      .from(bucket)
      .upload(storagePath, buffer, { contentType: file.mime, upsert: false });
    if (uploadError) {
      console.warn(`Skipping ${file.name}: ${uploadError.message}`);
      continue;
    }

    const { error: insertError } = await admin.from("samples").insert({
      user_id: user.id,
      type: file.type,
      storage_path: storagePath,
      file_name: file.name,
      mime_type: file.mime,
      size_bytes: buffer.byteLength,
      angle: file.type === "image" ? "front" : null,
      duration_sec: null,
    });

    if (insertError) {
      await admin.storage.from(bucket).remove([storagePath]);
      console.warn(`Skipping ${file.name}: ${insertError.message}`);
      continue;
    }
    uploaded += 1;
    console.log(`Enrolled ${file.type}: ${file.name}`);
  }

  printFooter(email, password, uploaded);
}

function printFooter(email, password, count) {
  console.log("\nDemo account ready");
  console.log(`  email:    ${email}`);
  console.log(`  password: ${password}`);
  console.log(`  samples:  ${count}`);
  console.log("\nSign in at /login, or use the email magic link.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
