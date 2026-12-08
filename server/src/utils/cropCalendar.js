
function addDays(date, days) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function generateCropTasks(
  sowingDate,
  expectedHarvestDate,
  cropDurationDays
) {
  const midpoint = Math.max(
    14,
    Math.floor(cropDurationDays / 2)
  );

  const tasks = [
    {
      title: "Seed and field preparation review",
      category: "seed",
      dueDate: addDays(sowingDate, -7),
      description:
        "Check seed label, variety, lot and expiry. Follow verified local crop advice for seed treatment and field preparation.",
    },
    {
      title: "Planned sowing",
      category: "sowing",
      dueDate: new Date(sowingDate),
      description:
        "Record actual sowing once completed. Confirm the selected season and sowing window with the local crop advisory.",
    },
    {
      title: "Crop emergence check",
      category: "growth",
      dueDate: addDays(sowingDate, 7),
      description:
        "Inspect emergence and stand uniformity. Timing can differ by crop, variety, moisture and temperature.",
    },
    {
      title: "Field health inspection",
      category: "health",
      dueDate: addDays(sowingDate, 14),
      description:
        "Observe leaves, stems, pests, weeds and unusual symptoms. Record photographs when needed.",
    },
    {
      title: "Mid-cycle crop review",
      category: "growth",
      dueDate: addDays(sowingDate, midpoint),
      description:
        "Review crop stage and compare field condition with advice for this specific crop and variety.",
    },
    {
      title: "Harvest readiness review",
      category: "harvest",
      dueDate: addDays(expectedHarvestDate, -7),
      description:
        "Treat this as a planning reminder. Confirm actual maturity and harvest timing for the selected variety.",
    },
    {
      title: "Estimated harvest date",
      category: "harvest",
      dueDate: new Date(expectedHarvestDate),
      description:
        "Estimated date only. Update the actual harvest date after checking crop maturity and local advice.",
    },
  ];

  return tasks.sort(
    (a, b) => a.dueDate.getTime() - b.dueDate.getTime()
  );
}