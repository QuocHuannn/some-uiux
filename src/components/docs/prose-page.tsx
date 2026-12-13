import type { ComponentType } from "react";
import { DocsLayout, DocsPager } from "@/components/ui/some-uiux/blocks/docs/docs-layout";
import { DocsPageHeader, type DocsPageLink } from "@/components/ui/some-uiux/blocks/docs/docs-page-header";
import { categoryOf, neighbours, type Neighbour } from "@/lib/docs";
import { REPO_URL } from "@/lib/site";
import type { PageEntry } from "@/content/index.generated";
import { CopyPage } from "./copy-page";
import { NextLink } from "./next-link";
import { ProseToc } from "./prose-toc";

/** A previous / next link; one that leaves the sidebar section names it ("Components › Button"). */
const pageLink = (p: Neighbour | null): DocsPageLink | null => p && { href: `/docs/${p.slug}`, title: p.title, section: p.crossing };

/** A prose page: header, the MDX body, previous / next. */
export function ProsePage({ page, Content }: { page: PageEntry; Content: ComponentType }) {
  const { prev, next } = neighbours(page.slug);
  const category = categoryOf(page.slug);
  const prevLink = pageLink(prev);
  const nextLink = pageLink(next);
  return (
    <DocsLayout width="prose" toc={<ProseToc />} footer={<DocsPager prev={prevLink} next={nextLink} linkAs={NextLink} />}>
      <article>
        <DocsPageHeader
          title={page.title}
          lead={page.description}
          breadcrumb={[...(category ? [{ label: category.label, href: category.href }] : []), { label: page.title }]}
          actions={<CopyPage slug={page.slug} sourceUrl={`${REPO_URL}/blob/main/content/pages/${page.slug}.mdx`} />}
          prev={prevLink}
          next={nextLink}
          linkAs={NextLink}
        />
        <div className="pt-6">
          <Content />
        </div>
      </article>
    </DocsLayout>
  );
}
