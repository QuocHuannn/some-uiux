import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsFrame } from "@/components/docs/docs-frame";
import { GroupPage } from "@/components/docs/group-page";
import { groupSections } from "@/components/docs/library/library-data";
import { LibraryWall } from "@/components/docs/library/library-wall";
import { getGroup, visibleGroupSlugs } from "@/lib/docs";

export const dynamicParams = false;

export const generateStaticParams = () => visibleGroupSlugs().map((name) => ({ name }));

export async function generateMetadata({ params }: PageProps<"/docs/group/[name]">): Promise<Metadata> {
  const group = getGroup((await params).name);
  return group ? { title: group.title, description: group.description, alternates: { canonical: `/docs/group/${group.slug}` } } : {};
}

export default async function Group({ params }: PageProps<"/docs/group/[name]">) {
  const { name } = await params;
  const sections = groupSections(name);
  if (sections) return <LibraryWall key={name} sections={sections} />;
  const group = getGroup(name);
  if (!group) notFound();
  return (
    <DocsFrame>
      <GroupPage group={group} />
    </DocsFrame>
  );
}
