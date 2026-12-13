import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/some-uiux/accordion";

export const title = "Accordion";
export const flush = true;

export default function AccordionExample() {
  return (
    <div className="mx-auto w-full max-w-md py-10">
      <Accordion defaultValue="what">
        <AccordionItem value="what">
          <AccordionTrigger>What is some-uiux?</AccordionTrigger>
          <AccordionContent>Agent views and the base components around them, copied into your repo with the some-uiux CLI.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="install">
          <AccordionTrigger>How do I install a piece?</AccordionTrigger>
          <AccordionContent>Run the CLI with the name of the piece. It writes the source files into your project, so you own them.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="theme">
          <AccordionTrigger>Does it follow my theme?</AccordionTrigger>
          <AccordionContent>Yes. Every piece reads your colour and radius tokens, so it matches the app it sits in.</AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
