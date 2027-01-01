import type { ComponentType } from "react";
import { Head } from "@/components/site/take-head";
import { nameVars } from "@/components/site/thing";
import type { PageEntry } from "@/content/index.generated";
import { categoryOf, getPage, isDoc, neighbours, pageOrder } from "@/lib/docs";
import { nameFit } from "@/lib/grounds";
import { REPO_URL } from "@/lib/site";
import { CopyPage } from "./copy-page";
import { DocsFrame } from "./docs-frame";
import { NextLink } from "./next-link";
import { ProseToc } from "./prose-toc";

/** The page's description, or its first sentence when it is more than a few lines: the whole of it is for search engines. */
const lead = (text: string) => (text.length > 220 ? text.split(/(?<=[.!?])\s/)[0] : text);

/** A prose page: its name, one line on what it is for, the MDX body, and the page to read next. */
export function ProsePage({ page, Content }: { page: PageEntry; Content: ComponentType }) {
  const { prev, next } = neighbours(page.slug);
  const category = categoryOf(page.slug);
  const docs = pageOrder().filter((slug) => isDoc(getPage(slug)!));
  return (
    <DocsFrame>
      <div className="site-doc">
        <header>
          <Head
            crumbs={[{ label: "Docs", href: "/docs/group/docs" }, ...(category ? [{ label: category.label, href: category.href }] : [])]}
            prev={prev && { href: `/docs/${prev.slug}`, title: prev.title }}
            next={next && { href: `/docs/${next.slug}`, title: next.title }}
            place={[docs.indexOf(page.slug) + 1, docs.length]}
            title={page.title}
            name={nameFit(page.title)}
            what={lead(page.description)}
          />
          <div className="site-doc-copy site-kit">
            <CopyPage slug={page.slug} sourceUrl={`${REPO_URL}/blob/main/content/pages/${page.slug}.mdx`} />
          </div>
        </header>
        <article className="site-prose">
          <Content />
        </article>
        <ProseToc />
      </div>
      {next && (
        <nav aria-label="Next page" className="site-onward">
          <NextLink href={`/docs/${next.slug}`} rel="next">
            <span>{next.crossing ? `Next, in ${next.crossing}` : "Next"}</span>
            <span className="site-fit block">
              <span className="site-name" style={nameVars(nameFit(next.title))}>
                {next.title}
              </span>
            </span>
          </NextLink>
        </nav>
      )}
    </DocsFrame>
  );
}
