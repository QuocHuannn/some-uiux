"use client";

import { useState } from "react";
import { ModelLeaderboard, type LeaderboardModel } from "@/components/ui/some-uiux/model-leaderboard/model-leaderboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Model Leaderboard";

const TASKS = [
  { id: "overall", label: "Overall" },
  { id: "coding", label: "Coding" },
  { id: "support", label: "Support replies" },
  { id: "extraction", label: "Extraction" },
];

/** Elo from blind pairwise votes in the internal arena, November. Prices are blended USD per 1M tokens. */
const MODELS: LeaderboardModel[] = [
  {
    id: "large-v4",
    name: "Large v4",
    provider: "Halden AI",
    cost: 9.0,
    latency: 1240,
    scores: {
      overall: { score: 1312, ci: [1305, 1319], winRate: 0.71, votes: 18420, previousRank: 1 },
      coding: { score: 1338, ci: [1327, 1349], winRate: 0.74, votes: 6210, previousRank: 2 },
      support: { score: 1281, ci: [1270, 1292], winRate: 0.66, votes: 5120, previousRank: 1 },
      extraction: { score: 1290, ci: [1278, 1302], winRate: 0.68, votes: 3980, previousRank: 1 },
    },
  },
  {
    id: "reason-2",
    name: "Reasoner 2",
    provider: "Bluebird Labs",
    cost: 12.5,
    latency: 3880,
    scores: {
      overall: { score: 1296, ci: [1287, 1305], winRate: 0.68, votes: 12890, previousRank: 3 },
      coding: { score: 1351, ci: [1338, 1364], winRate: 0.77, votes: 5480, previousRank: 1 },
      support: { score: 1236, ci: [1222, 1250], winRate: 0.57, votes: 3010, previousRank: 4 },
      extraction: { score: 1274, ci: [1260, 1288], winRate: 0.64, votes: 2950, previousRank: 2 },
    },
  },
  {
    id: "ours",
    name: "Support Tuned 3",
    provider: "Your workspace",
    cost: 1.8,
    latency: 610,
    scores: {
      overall: { score: 1268, ci: [1258, 1278], winRate: 0.61, votes: 9340, previousRank: 6 },
      support: { score: 1302, ci: [1291, 1313], winRate: 0.72, votes: 4870, previousRank: 3 },
      extraction: { score: 1219, ci: [1203, 1235], winRate: 0.52, votes: 1210, previousRank: 5 },
    },
  },
  {
    id: "fast-v4",
    name: "Fast v4",
    provider: "Halden AI",
    cost: 0.9,
    latency: 420,
    scores: {
      overall: { score: 1251, ci: [1243, 1259], winRate: 0.58, votes: 16730, previousRank: 4 },
      coding: { score: 1226, ci: [1214, 1238], winRate: 0.53, votes: 5900, previousRank: 4 },
      support: { score: 1258, ci: [1247, 1269], winRate: 0.61, votes: 5560, previousRank: 2 },
      extraction: { score: 1251, ci: [1239, 1263], winRate: 0.6, votes: 4120, previousRank: 3 },
    },
  },
  {
    id: "open-70b",
    name: "Open 70B Instruct",
    provider: "Community weights",
    cost: 0.7,
    latency: 980,
    scores: {
      overall: { score: 1249, ci: [1238, 1260], winRate: 0.57, votes: 10210, previousRank: 5 },
      coding: { score: 1247, ci: [1233, 1261], winRate: 0.56, votes: 4630, previousRank: 3 },
      support: { score: 1214, ci: [1201, 1227], winRate: 0.5, votes: 2880, previousRank: 5 },
      extraction: { score: 1233, ci: [1219, 1247], winRate: 0.55, votes: 2410, previousRank: 4 },
    },
  },
  {
    id: "mini-2",
    name: "Mini 2",
    provider: "Bluebird Labs",
    cost: 0.3,
    latency: 290,
    scores: {
      overall: { score: 1187, ci: [1176, 1198], winRate: 0.44, votes: 8760, previousRank: 2 },
      coding: { score: 1164, ci: [1149, 1179], winRate: 0.4, votes: 3020, previousRank: 5 },
      support: { score: 1203, ci: [1190, 1216], winRate: 0.48, votes: 2440, previousRank: 6 },
      extraction: { score: 1198, ci: [1184, 1212], winRate: 0.47, votes: 1980, previousRank: 6 },
    },
  },
];

export default function ModelLeaderboardExample() {
  const [set, setSet] = useState("all");
  const [picked, setPicked] = useState<string | null>(null);

  return (
    <>
      <div className="w-full max-w-[860px]">
        <Card>
          <CardHeader>
            <CardTitle>Model leaderboard</CardTitle>
            <CardDescription>Elo from blind pairwise votes in the internal arena, November, with 95% intervals</CardDescription>
          </CardHeader>
          <CardContent>
            <ModelLeaderboard
              label="Model leaderboard, November arena"
              models={set === "empty" ? [] : MODELS}
              tasks={TASKS}
              scoreLabel="Elo"
              highlight="ours"
              onSelect={(m) => setPicked(m.name)}
              empty="No votes yet this month"
            />
            <p role="status" className="mt-3 min-h-5 text-[12.5px] text-muted-foreground">
              {picked ? `Opened the eval history of ${picked}.` : "Press a model name to open its eval history."}
            </p>
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl aria-label="Data" size="sm" value={set} onValueChange={setSet} options={[{ value: "all", label: "6 models" }, { value: "empty", label: "Empty" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
