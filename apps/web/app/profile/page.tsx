"use client";

import { StudyPage } from "../study";
import { AvailabilityEditor } from "./availability";
import type { Availability } from "../../../../packages/contracts/api";

export default function Profile() {
  return <StudyPage<Availability> title="Profile" path="/availability">
    {(initial, request) => <AvailabilityEditor initial={initial} request={request} />}
  </StudyPage>;
}
