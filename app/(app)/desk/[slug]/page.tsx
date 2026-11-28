"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { DESK } from "@/components/roles/Desk";

export default function DeskPage() {
  const { slug } = useParams<{ slug: string }>();
  const { role } = useStore();
  const router = useRouter();
  const item = DESK[role].find((d) => d.slug === slug);
  // Switching persona on another role's desk page lands you on your own first desk page
  useEffect(() => { if (!item) router.replace(`/desk/${DESK[role][0].slug}`); }, [item, role, router]);
  if (!item) return <div className="py-20 text-center text-mute">Opening your desk...</div>;
  const Page = item.Page;
  return <Page />;
}
