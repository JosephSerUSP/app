import { NextResponse } from "next/server";
import { listEntities } from "@/lib/db";
import { readPage } from "@/lib/pages";

export async function GET() {
  const entities = listEntities();
  const pages = entities.map((e) => {
    const page = readPage(e.file_path);
    return {
      id: e.id,
      type: e.type,
      title: e.title,
      tags: JSON.parse(e.tags || "[]"),
      projects: JSON.parse(e.projects || "[]"),
      status: e.status,
      confidence: e.confidence,
      canonicity: e.canonicity,
      role: e.role,
      subtype: e.subtype,
      updatedAt: e.updated_at,
      content: page?.content ?? "",
      changelog: page?.data.changelog ?? [],
      links: page?.data.links ?? [],
    };
  });
  return NextResponse.json({ pages });
}
