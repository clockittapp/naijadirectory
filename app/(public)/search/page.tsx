import { redirect } from "next/navigation";

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchRedirectPage({
  searchParams,
}: SearchPageProps) {
  const { q } = await searchParams;
  const trimmed = q?.trim();
  if (trimmed) {
    redirect(`/explore?q=${encodeURIComponent(trimmed)}`);
  }
  redirect("/explore");
}
