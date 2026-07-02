// Mock data for SolarAIM application - Vallibel Power Erathna PLC
// Dolahena Estate Solar PV Plant

export const PLANT_INFO = {
  name: "Dolahena Estate Solar PV Plant",
  operator: "Vallibel Power Erathna PLC",
  location: "Dolahena, Sri Lanka",
  capacity: "7.29 MW",
};

export const BLOCKS = ["T1", "T2", "T3", "T4"];
export const INVERTERS = ["I01", "I02", "I03", "I04", "I05", "I06", "I07", "I08", "I09"];

// Generate 28 slot IDs: S01 to S28
export const SLOTS = Array.from({ length: 28 }, (_, i) => {
  const num = i + 1;
  return `S${num < 10 ? '0' : ''}${num}`;
});

// Deterministic generation of active/inactive slots to get exactly 811 active strings
// Total slots: 4 blocks * 9 inverters * 28 slots = 1008 slots.
// We need exactly 811 active strings, meaning 197 inactive/empty slots.
// Let's distribute 197 inactive slots:
// 19 inverters have 5 inactive slots (S24-S28) -> 95 inactive
// 17 inverters have 6 inactive slots (S23-S28) -> 102 inactive
// Total inactive = 197.
export const isSlotActive = (block, inverter, slotId) => {
  const blockIdx = BLOCKS.indexOf(block);
  const invIdx = INVERTERS.indexOf(inverter);
  const invGlobalIdx = blockIdx * 9 + invIdx; // 0 to 35
  const slotNum = parseInt(slotId.substring(1), 10); // 1 to 28

  // Deterministic rule for inactive count:
  // Global indices 0 to 18 (19 inverters) have 5 inactive slots (S24-S28)
  // Global indices 19 to 35 (17 inverters) have 6 inactive slots (S23-S28)
  const inactiveLimit = invGlobalIdx < 19 ? 24 : 23; 
  return slotNum < inactiveLimit;
};

// Generate initial slot configurations
// Includes status, reason if inactive, deactivation timestamp, etc.
export const generateInverterSlots = (block, inverter) => {
  return SLOTS.map(slotId => {
    const active = isSlotActive(block, inverter, slotId);
    return {
      id: slotId,
      address: `${block}-${inverter}-${slotId}`,
      active,
      status: active ? "Active" : "Inactive",
      reason: active ? "" : "Temporarily Offline", // Demonstrate inactive state
      lastChanged: active ? "2026-03-01 00:00" : "2026-06-15 08:30",
      changedBy: active ? "System" : "K. Perera (EE)",
    };
  });
};

// Active Alerts based on prompt
export const INITIAL_ACTIVE_ALERTS = [
  {
    id: "alert-1",
    stringAddress: "T1-I03-S07",
    actualCurrent: 3.2,
    expectedCurrent: 5.8,
    deviation: 44.8,
    detectedAt: "08:23 today",
    status: "FIRING",
    notes: [],
  },
  {
    id: "alert-2",
    stringAddress: "T2-I07-S19",
    actualCurrent: 4.1,
    expectedCurrent: 5.6,
    deviation: 26.8,
    detectedAt: "09:45 today",
    status: "FIRING",
    notes: [],
  },
  {
    id: "alert-3",
    stringAddress: "T3-I02-S11",
    actualCurrent: 2.8,
    expectedCurrent: 5.9,
    deviation: 52.5,
    detectedAt: "07:11 today",
    status: "ACKNOWLEDGED",
    notes: [
      {
        id: "note-1",
        author: "S. Wickremasinghe (Lead Engineer)",
        text: "Confirmed drop in output. Inspecting physically after peak hours.",
        timestamp: "07:30 today",
      }
    ],
  },
  {
    id: "alert-4",
    stringAddress: "T4-I09-S03",
    actualCurrent: 0.0,
    expectedCurrent: 5.7,
    deviation: 100.0,
    detectedAt: "06:58 today",
    status: "FIRING",
    notes: [],
  },
];

// Resolved Alerts for Alert History
export const RESOLVED_ALERTS_HISTORY = [
  {
    id: "history-1",
    stringAddress: "T1-I01-S05",
    actualCurrent: 4.5,
    expectedCurrent: 5.8,
    deviation: 22.4,
    detectedAt: "Yesterday 09:15",
    resolvedAt: "Yesterday 11:30",
    status: "RESOLVED",
    notes: "Minor shading from overhanging branches. Trimmed.",
  },
  {
    id: "history-2",
    stringAddress: "T2-I04-S22",
    actualCurrent: 0.0,
    expectedCurrent: 5.5,
    deviation: 100.0,
    detectedAt: "2 days ago 08:00",
    resolvedAt: "2 days ago 10:15",
    status: "RESOLVED",
    notes: "Blown string fuse replaced. String operational.",
  },
  {
    id: "history-3",
    stringAddress: "T3-I05-S12",
    actualCurrent: 3.1,
    expectedCurrent: 5.7,
    deviation: 45.6,
    detectedAt: "3 days ago 11:10",
    resolvedAt: "3 days ago 14:00",
    status: "RESOLVED",
    notes: "Dirty panel surface cleaned. Power restored.",
  },
  {
    id: "history-4",
    stringAddress: "T4-I01-S08",
    actualCurrent: 3.8,
    expectedCurrent: 5.8,
    deviation: 34.5,
    detectedAt: "4 days ago 10:20",
    resolvedAt: "4 days ago 12:45",
    status: "RESOLVED",
    notes: "Connector water ingress cleaned and resealed.",
  },
  {
    id: "history-5",
    stringAddress: "T1-I08-S14",
    actualCurrent: 4.0,
    expectedCurrent: 5.6,
    deviation: 28.6,
    detectedAt: "5 days ago 09:00",
    resolvedAt: "5 days ago 10:30",
    status: "RESOLVED",
    notes: "Localized cloud cover. Automatically resolved.",
  },
  {
    id: "history-6",
    stringAddress: "T2-I02-S02",
    actualCurrent: 0.0,
    expectedCurrent: 5.9,
    deviation: 100.0,
    detectedAt: "6 days ago 07:30",
    resolvedAt: "6 days ago 09:00",
    status: "RESOLVED",
    notes: "Breaker tripped during maintenance, reset.",
  },
  {
    id: "history-7",
    stringAddress: "T3-I09-S20",
    actualCurrent: 3.6,
    expectedCurrent: 5.7,
    deviation: 36.8,
    detectedAt: "7 days ago 14:15",
    resolvedAt: "7 days ago 16:30",
    status: "RESOLVED",
    notes: "Cable hot spot repaired by replacing MC4 connector.",
  },
  {
    id: "history-8",
    stringAddress: "T4-I03-S11",
    actualCurrent: 4.2,
    expectedCurrent: 5.8,
    deviation: 27.6,
    detectedAt: "8 days ago 10:00",
    resolvedAt: "8 days ago 11:30",
    status: "RESOLVED",
    notes: "Inverter restart cleared string communication lag.",
  },
  {
    id: "history-9",
    stringAddress: "T1-I05-S18",
    actualCurrent: 1.5,
    expectedCurrent: 5.5,
    deviation: 72.7,
    detectedAt: "9 days ago 08:45",
    resolvedAt: "9 days ago 13:00",
    status: "RESOLVED",
    notes: "Bird droppings cleaned from string panel array.",
  },
  {
    id: "history-10",
    stringAddress: "T2-I09-S06",
    actualCurrent: 3.0,
    expectedCurrent: 5.6,
    deviation: 46.4,
    detectedAt: "10 days ago 12:00",
    resolvedAt: "10 days ago 14:15",
    status: "RESOLVED",
    notes: "Tracker calibration issue fixed. Panel angle adjusted.",
  },
];

// String Output vs Baseline Trend - 7 Days (for String Detail modal)
export const STRING_TREND_DATA = [
  { day: "Day 1", actual: 5.7, expected: 5.8 },
  { day: "Day 2", actual: 5.8, expected: 5.8 },
  { day: "Day 3", actual: 5.6, expected: 5.7 },
  { day: "Day 4", actual: 5.7, expected: 5.8 },
  { day: "Day 5", actual: 3.4, expected: 5.8 }, // Dip below baseline
  { day: "Day 6", actual: 3.2, expected: 5.7 }, // Stays below
  { day: "Day 7", actual: 3.2, expected: 5.8 },
];

// Real-time daily generation power curve (06:00 to 18:00)
export const DAILY_POWER_CURVE = [
  { time: "06:00", power: 0.0 },
  { time: "07:00", power: 0.8 },
  { time: "08:00", power: 2.2 },
  { time: "09:00", power: 4.1 },
  { time: "10:00", power: 5.8 },
  { time: "11:00", power: 6.9 },
  { time: "12:00", power: 7.29 }, // Peak
  { time: "13:00", power: 7.15 },
  { time: "14:00", power: 6.2 },
  { time: "15:00", power: 4.8 },
  { time: "16:00", power: 2.9 },
  { time: "17:00", power: 1.1 },
  { time: "18:00", power: 0.0 },
];

// Reference Baselines Data
export const MOCK_BASELINES = [
  { slotId: "T1-I03-S07", month: "July", hour: "12:00", irradiance: "800 W/m²", expectedCurrent: 5.8, sampleCount: 270, status: "OK" },
  { slotId: "T1-I03-S08", month: "July", hour: "12:00", irradiance: "800 W/m²", expectedCurrent: 5.9, sampleCount: 270, status: "OK" },
  { slotId: "T1-I03-S09", month: "July", hour: "12:00", irradiance: "800 W/m²", expectedCurrent: 0.0, sampleCount: 12, status: "Insufficient Data" }, // Styled amber
  { slotId: "T2-I01-S01", month: "July", hour: "10:00", irradiance: "600 W/m²", expectedCurrent: 4.2, sampleCount: 180, status: "OK" },
  { slotId: "T2-I01-S02", month: "July", hour: "10:00", irradiance: "600 W/m²", expectedCurrent: 4.3, sampleCount: 180, status: "OK" },
  { slotId: "T2-I01-S03", month: "July", hour: "14:00", irradiance: "700 W/m²", expectedCurrent: 5.0, sampleCount: 210, status: "OK" },
  { slotId: "T3-I05-S04", month: "July", hour: "11:00", irradiance: "700 W/m²", expectedCurrent: 5.1, sampleCount: 210, status: "OK" },
  { slotId: "T3-I05-S05", month: "July", hour: "11:00", irradiance: "700 W/m²", expectedCurrent: 5.0, sampleCount: 210, status: "OK" },
  { slotId: "T4-I02-S15", month: "July", hour: "13:00", irradiance: "900 W/m²", expectedCurrent: 6.2, sampleCount: 240, status: "OK" },
  { slotId: "T4-I02-S16", month: "July", hour: "13:00", irradiance: "900 W/m²", expectedCurrent: 6.1, sampleCount: 240, status: "OK" },
  { slotId: "T4-I03-S01", month: "August", hour: "12:00", irradiance: "800 W/m²", expectedCurrent: 5.7, sampleCount: 265, status: "OK" },
  { slotId: "T4-I03-S02", month: "August", hour: "12:00", irradiance: "800 W/m²", expectedCurrent: 5.8, sampleCount: 265, status: "OK" },
];

// Audit Log for Slot Management
export const MOCK_AUDIT_LOGS = [
  { slotId: "T1-I03-S14", action: "DEACTIVATED", performedBy: "M. Silva (EE)", timestamp: "2026-06-28 14:32", reason: "Temporarily Offline (Panel Crack)" },
  { slotId: "T2-I05-S27", action: "SWAPPED", performedBy: "R. Fernando (Tech)", timestamp: "2026-06-25 09:15", reason: "Swapped with T2-I05-S28 during tracker fix" },
  { slotId: "T3-I01-S04", action: "ACTIVATED", performedBy: "K. Perera (EE)", timestamp: "2026-06-20 11:00", reason: "Re-commissioned after bypass diode swap" },
  { slotId: "T4-I09-S22", action: "DEACTIVATED", performedBy: "System", timestamp: "2026-06-18 18:00", reason: "Empty Slot (De-populated)" },
];

// Predefined heat-map status for Inverters across blocks to guarantee visual requirements:
// Roughly: 30 green, 4 amber, 2 red.
// Red (firing alerts in T1-I03, T4-I09):
// T1-I03 (contains alert S07 firing) -> RED
// T4-I09 (contains alert S03 firing) -> RED
// Amber:
// T2-I07 (contains alert S19 firing @ 26.8% - warning) -> AMBER
// T3-I02 (contains alert S11 acknowledged @ 52.5%) -> AMBER
// Let's add 2 more Amber for design consistency:
// T1-I06 -> AMBER (approaching deviation)
// T3-I08 -> AMBER (approaching deviation)
// The rest (30) are GREEN.
export const getInverterStatus = (block, inverter) => {
  if ((block === "T1" && inverter === "I03") || (block === "T4" && inverter === "I09")) {
    return "red";
  }
  if (
    (block === "T2" && inverter === "I07") ||
    (block === "T3" && inverter === "I02") ||
    (block === "T1" && inverter === "I06") ||
    (block === "T3" && inverter === "I08")
  ) {
    return "amber";
  }
  return "green";
};
