import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";

export const title = "Code Block";

const CODE = `import { streamText } from "ai";

export async function POST(req: Request) {
  const { messages } = await req.json();

  const result = streamText({
    model: "atlas/atlas-5",
    system: "You answer from the docs and cite the page.",
    messages,
    maxSteps: 4,
  });

  return result.toDataStreamResponse();
}`;

export default function CodeBlockExample() {
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <CodeBlock filename="app/api/chat/route.ts" language="ts" lineNumbers highlightLines="6-10" code={CODE} />
    </div>
  );
}
