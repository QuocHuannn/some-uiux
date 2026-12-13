/** @registry name="agent-cli-core" type="ui" files="THIRD_PARTY_NOTICES.md" title="Agent CLI Core" description="What every Agent CLI theme shares: the five themes (skins and tokens), the theme context and surface, the script and still-session model, the line diff, the grammar of parts and the marks the headers open with." */
/**
 * The shared core of Agent CLI. The themes are skins over one grammar; agent-cli puts the theme headers and slash
 * menus on top and composes a replayed session.
 */

export * from "./agent-cli-skins";
export * from "./agent-cli-utils";
export * from "./agent-cli-diff";
export * from "./agent-cli-look";
export * from "./agent-cli-art";
export * from "./agent-cli-header";
export * from "./agent-cli-grammar";
export * from "./agent-cli-frame";
