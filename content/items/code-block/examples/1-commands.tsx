import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";

export const title = "Commands";

export default function CodeBlockCommandsExample() {
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <CodeBlock language="bash" wrapToggle={false} code={`npx shadcn@latest add https://someuiux.ventrarocket.vn/r/code-block.json\nbun add react react-dom`} />
    </div>
  );
}
