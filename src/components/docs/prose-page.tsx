import type { ComponentType } from "react";
import { Icon } from "@/components/site/icons";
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
          <nav aria-label="Where this is" className="site-crumb">
            {/* On a phone the line above already says Docs. */}
            <NextLink href="/docs/group/docs" className="max-[719px]:hidden">
              Docs
            </NextLink>
            {category && (
              <>
                <span aria-hidden="true" className="max-[719px]:hidden">
                  /
                </span>
                <NextLink href={category.href}>{category.label}</NextLink>
              </>
            )}
            <span className="ml-auto flex items-center min-[720px]:ml-1">
              {prev && (
                <NextLink href={`/docs/${prev.slug}`} rel="prev" className="site-ib" aria-label={`Previous: ${prev.title}`} title={prev.title}>
                  <Icon name="left" />
                </NextLink>
              )}
              <span className="whitespace-nowrap">
                {docs.indexOf(page.slug) + 1} of {docs.length}
              </span>
              {next && (
                <NextLink href={`/docs/${next.slug}`} rel="next" className="site-ib" aria-label={`Next: ${next.title}`} title={next.title}>
                  <Icon name="right" />
                </NextLink>
              )}
            </span>
          </nav>
          <div className="site-fit pt-3 pb-5">
            <h1 className="site-name" style={nameVars(nameFit(page.title))}>
              {page.title}
            </h1>
          </div>
          <p className="site-lead">{lead(page.description)}</p>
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
