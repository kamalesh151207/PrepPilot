"use client";

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

export default function SkillRadarChart({
  data,
}: {
  data: { skill: string; Current: number; Required: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart data={data}>
        <PolarGrid stroke="var(--border)" />
        <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11, fill: "var(--muted)" }} />
        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
        <Radar
          name="Current"
          dataKey="Current"
          stroke="var(--primary)"
          fill="var(--primary)"
          fillOpacity={0.35}
        />
        <Radar
          name="Required"
          dataKey="Required"
          stroke="var(--accent)"
          fill="var(--accent)"
          fillOpacity={0.15}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--border)",
            color: "var(--text)",
            borderRadius: "12px",
          }}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
