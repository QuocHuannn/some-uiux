"use client";

import { DatasetManager } from "@/components/ui/some-uiux/dataset-manager/dataset-manager";
import { DATASETS, TRACES } from "../demo";

export const title = "A dataset open";

export default function ADatasetOpen() {
  return <DatasetManager defaultDatasets={DATASETS} defaultOpenId="ds_support" traces={TRACES} className="h-[44rem]" />;
}
