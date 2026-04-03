"use client";

import React from "react";
import { AuroraBackgroundDemo } from "@/components/ui/demo";

export default function GlobalBackground() {
  return (
    <div className="absolute inset-0 z-[-1]">
      <AuroraBackgroundDemo />
    </div>
  );
}
