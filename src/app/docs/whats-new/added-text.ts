const some = (n: number, one: string) => (n ? [`${n} ${one}${n === 1 ? "" : "s"}`] : []);

/** What a release added, in words: "8 style kits and 45 new pages"; empty when it only changed things. */
export const addedText = ({ kits, pages }: { kits: number; pages: number }): string => [...some(kits, "style kit"), ...some(pages, "new page")].join(" and ");
