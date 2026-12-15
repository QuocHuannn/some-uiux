"use client";

import { useEffect, useRef, useState } from "react";
import { FeatureVoting } from "@/components/ui/some-uiux/feature-voting/feature-voting";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { MEAL_IDEAS, wait } from "./demo-data";

export const title = "Feature Voting";

export default function FeatureVotingExample() {
  const [failVotes, setFailVotes] = useState(false);
  const [failPost, setFailPost] = useState(false);
  const flags = useRef({ failVotes, failPost });
  useEffect(() => {
    flags.current = { failVotes, failPost };
  }, [failVotes, failPost]);

  return (
    <>
      <div className="mx-auto w-full max-w-[680px] p-4 sm:p-6">
        <FeatureVoting
          title="Ideas for the meal planner"
          description="Tell us what would make planning meals easier. The most wanted ideas go first."
          defaultRequests={MEAL_IDEAS}
          onVote={async (_id, _voted, signal) => {
            await wait(450, signal);
            if (flags.current.failVotes) throw new Error("The vote service is down");
          }}
          onSubmit={async (_idea, signal) => {
            await wait(700, signal);
            if (flags.current.failPost) {
              setFailPost(false);
              throw new Error("The board is read-only for a moment.");
            }
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Votes">
            <Switch checked={failVotes} onCheckedChange={setFailVotes} label="Votes fail to save" />
          </PanelRow>
          <PanelRow label="Posting">
            <Switch checked={failPost} onCheckedChange={setFailPost} label="Fail the next post" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
