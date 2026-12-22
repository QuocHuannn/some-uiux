import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GroupPage } from "@/components/docs/group-page";
import { getGroup, visibleGroupSlugs } from "@/lib/docs";

export const dynamicParams = false;

export const generateStaticParams = () => visibleGroupSlugs().map((name) => ({ name }));

export async function generateMetadata({ params }: PageProps<"/docs/group/[name]">): Promise<Metadata> {
  const group = getGroup((await params).name);
  return group ? { title: group.title, description: group.description, alternates: { canonical: `/docs/group/${group.slug}` } } : {};
}

export default async function Group({ params }: PageProps<"/docs/group/[name]">) {
  const group = getGroup((await params).name);
  if (!group) notFound();
  return <GroupPage group={group} />;
}
