"use client";

import { useState } from "react";
import { AiTranslate } from "@/components/ui/some-uiux/ai-translate/ai-translate";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const LONG_EN =
  "Quarterly review notes for the field team. The new handheld scanners arrived in every depot except the two coastal ones, which get theirs on the 14th. Battery life is holding up at about 11 hours per shift, well above the 8 we planned for. The pilot of shared vans in the city centre will continue through March, and we will decide on a wider rollout after the next review. Please keep logging every failed scan with a photo, because the vendor asked for at least 200 examples before the firmware update. Finally, the depot in the north moves to its new building in April, so expect two quiet days around the move.";

const LONG_FR =
  "Notes de la revue trimestrielle pour l'équipe terrain. Les nouveaux scanners portables sont arrivés dans tous les dépôts sauf les deux du littoral, qui recevront les leurs le 14. L'autonomie tient environ 11 heures par équipe, bien au-delà des 8 prévues. Le pilote des fourgons partagés en centre-ville continue jusqu'en mars, et nous déciderons d'un déploiement plus large après la prochaine revue. Continuez à signaler chaque lecture ratée avec une photo, car le fournisseur demande au moins 200 exemples avant la mise à jour du micrologiciel. Enfin, le dépôt du nord déménage dans son nouveau bâtiment en avril, prévoyez donc deux journées calmes autour du déménagement.";

const SHORT_DE = "Kurze Frage: Ist das Lager am Samstag geöffnet?";

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("long");

  return (
    <>
      {kind === "long" && (
        <AiTranslate
          className="mx-auto"
          text={LONG_EN}
          author={{ name: "Bartholomew Achterberg-Nakashima", role: "Regional operations director, North Atlantic depots" }}
          timestamp="Fri 16:02"
          translations={{ fr: LONG_FR }}
          model={{ name: "Lumen Swift 2, on device" }}
        />
      )}
      {kind === "bare" && <AiTranslate className="mx-auto" text={SHORT_DE} author={null} languages={["en", "fr", "ja"]} translations={{ en: "Quick question: is the warehouse open on Saturday?" }} />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "long", label: "Long text, one translation" },
                { value: "bare", label: "No byline, detected" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
