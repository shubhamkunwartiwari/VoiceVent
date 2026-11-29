import {
  formatLocationSummary,
  getDepartmentForCategory,
} from "./civic";
import type {
  ComplaintCategory,
  ExtractionResult,
  LetterResult,
  PortalMatch,
  UserDetails,
} from "./types";

const CITY_PORTALS: Array<{
  pattern: RegExp;
  portal: Omit<PortalMatch, "categoryPath">;
}> = [
  {
    pattern: /bengaluru|bangalore/i,
    portal: {
      id: "bbmp-sahaya",
      shortName: "BBMP Sahaya 2.0",
      name: "Bruhat Bengaluru Mahanagara Palike — Sahaya Portal",
      scope: "municipal",
      ministryOrBody: "BBMP (Bengaluru Municipal Corporation)",
      url: "https://sahaya.bbmp.gov.in/",
      noteEn:
        "Official Bengaluru municipal portal for roads, potholes, streetlights, drains, and waste.",
      noteHi:
        "बेंगलुरु में सड़क, गड्ढे, स्ट्रीटलाइट, नाली और कचरा शिकायतों के लिए आधिकारिक BBMP पोर्टल।",
    },
  },
  {
    pattern: /delhi|new delhi/i,
    portal: {
      id: "delhi-pgms",
      shortName: "Delhi PGMS",
      name: "Delhi Public Grievance Monitoring System (PGMS) / MCD",
      scope: "municipal",
      ministryOrBody: "Government of NCT of Delhi / MCD",
      url: "https://pgms.delhi.gov.in/",
      noteEn:
        "Official Delhi grievance portal routing complaints to MCD, PWD, DJB, and Power departments.",
      noteHi:
        "दिल्ली में MCD, PWD, जल बोर्ड और बिजली शिकायतों के लिए आधिकारिक PGMS पोर्टल।",
    },
  },
  {
    pattern: /mumbai|bombay/i,
    portal: {
      id: "bmc-mumbai",
      shortName: "MyBMC Portal",
      name: "Brihanmumbai Municipal Corporation (BMC) Citizen Portal",
      scope: "municipal",
      ministryOrBody: "Brihanmumbai Municipal Corporation (BMC)",
      url: "https://portal.mcgm.gov.in/",
      noteEn:
        "Official Mumbai municipal portal for ward-level civic grievance registration.",
      noteHi:
        "मुंबई में वार्ड स्तर की नागरिक शिकायतों के लिए आधिकारिक BMC पोर्टल।",
    },
  },
  {
    pattern: /hyderabad/i,
    portal: {
      id: "ghmc-hyderabad",
      shortName: "MyGHMC Grievance",
      name: "Greater Hyderabad Municipal Corporation — Grievance Redressal",
      scope: "municipal",
      ministryOrBody: "Greater Hyderabad Municipal Corporation (GHMC)",
      url: "https://igs.ghmc.gov.in/",
      noteEn:
        "Official Hyderabad municipal grievance portal for civic works and sanitation.",
      noteHi:
        "हैदराबाद में नागरिक और स्वच्छता शिकायतों के लिए आधिकारिक GHMC पोर्टल।",
    },
  },
  {
    pattern: /chennai/i,
    portal: {
      id: "gcc-chennai",
      shortName: "GCC Chennai PGR",
      name: "Greater Chennai Corporation — Public Grievance Redressal",
      scope: "municipal",
      ministryOrBody: "Greater Chennai Corporation (GCC)",
      url: "https://erp.chennaicorporation.gov.in/pgr/",
      noteEn:
        "Official Chennai municipal portal for ward complaints and status tracking.",
      noteHi:
        "चेन्नई में वार्ड शिकायत दर्ज करने और स्थिति देखने के लिए आधिकारिक GCC पोर्टल।",
    },
  },
  {
    pattern: /pune/i,
    portal: {
      id: "pmc-pune",
      shortName: "PMC Care",
      name: "Pune Municipal Corporation — PMC Care Grievance Portal",
      scope: "municipal",
      ministryOrBody: "Pune Municipal Corporation (PMC)",
      url: "https://complaint.pmc.gov.in/",
      noteEn:
        "Official Pune municipal portal for roads, water, drainage, and streetlights.",
      noteHi:
        "पुणे में सड़क, पानी, नाली और स्ट्रीटलाइट शिकायतों के लिए आधिकारिक PMC पोर्टल।",
    },
  },
];

const MINISTRY_CATEGORY_ROUTING: Record<
  ComplaintCategory,
  { ministry: string; categoryPath: string; extraPortal?: PortalMatch }
> = {
  road_pothole: {
    ministry: "Ministry of Housing and Urban Affairs (MoHUA) / State Urban Dept",
    categoryPath: "Civic Infrastructure → Roads, Footpaths & Pothole Repair",
  },
  garbage: {
    ministry: "Ministry of Housing and Urban Affairs — Swachh Bharat Mission (Urban)",
    categoryPath: "Sanitation → Solid Waste / Garbage Collection",
    extraPortal: {
      id: "swachh-mohua",
      shortName: "Swachh Bharat Urban",
      name: "MoHUA Swachh Bharat Mission (Urban) Citizen Portal",
      scope: "ministry",
      ministryOrBody: "Ministry of Housing & Urban Affairs (Govt. of India)",
      categoryPath: "Sanitation & Garbage Collection",
      url: "https://sbmurban.org/",
      noteEn:
        "Union Ministry of Housing & Urban Affairs portal for urban cleanliness and waste grievances.",
      noteHi:
        "शहरी स्वच्छता और कचरा प्रबंधन शिकायतों के लिए केंद्रीय आवास एवं शहरी कार्य मंत्रालय पोर्टल।",
    },
  },
  water_supply: {
    ministry: "Ministry of Jal Shakti / State Urban Water Board",
    categoryPath: "Drinking Water Supply → Leakage, Contamination or Irregular Supply",
  },
  drainage: {
    ministry: "Ministry of Housing and Urban Affairs / Municipal Storm Water Cell",
    categoryPath: "Drainage & Sewerage → Blocked Drain / Waterlogging",
  },
  streetlight: {
    ministry: "Ministry of Power / Municipal Electrical Wing",
    categoryPath: "Public Lighting → Non-functional Streetlights",
  },
  electricity: {
    ministry: "Ministry of Power / State Electricity Regulatory Commission",
    categoryPath: "Electricity Distribution → Power Outage / Line Fault",
    extraPortal: {
      id: "urja-mop",
      shortName: "Ministry of Power",
      name: "Ministry of Power — Consumer Grievance Resources",
      scope: "ministry",
      ministryOrBody: "Ministry of Power (Government of India)",
      categoryPath: "Electricity Supply & Outages",
      url: "https://powermin.gov.in/",
      noteEn:
        "Official Ministry of Power portal with links to state DISCOM grievance cells.",
      noteHi:
        "बिजली वितरण शिकायतों के लिए भारत सरकार के विद्युत मंत्रालय का आधिकारिक पोर्टल।",
    },
  },
  other: {
    ministry: "Department of Administrative Reforms & Public Grievances (DARPG)",
    categoryPath: "Public Grievances → Municipal / Local Civic Issue",
  },
};

export function getMatchedPortals(
  category: ComplaintCategory,
  city: string | null | undefined
): PortalMatch[] {
  const portals: PortalMatch[] = [];
  const dept = getDepartmentForCategory(category);
  const routing =
    MINISTRY_CATEGORY_ROUTING[category] ?? MINISTRY_CATEGORY_ROUTING.other;

  const trimmedCity = city?.trim() ?? "";
  if (trimmedCity) {
    const cityMatch = CITY_PORTALS.find((entry) =>
      entry.pattern.test(trimmedCity)
    );
    if (cityMatch) {
      portals.push({
        ...cityMatch.portal,
        categoryPath: `${dept} → ${routing.categoryPath}`,
      });
    }
  }

  portals.push({
    id: "cpgrams-india",
    shortName: "CPGRAMS (pgportal.gov.in)",
    name: "Centralized Public Grievance Redress and Monitoring System (CPGRAMS)",
    scope: "ministry",
    ministryOrBody: routing.ministry,
    categoryPath: routing.categoryPath,
    url: "https://pgportal.gov.in/",
    noteEn:
      "Official Government of India portal covering all Union Ministries and State Government grievance cells.",
    noteHi:
      "सभी केंद्रीय मंत्रालयों और राज्य शिकायत विभागों के लिए भारत सरकार का आधिकारिक CPGRAMS पोर्टल।",
  });

  if (routing.extraPortal) {
    portals.push(routing.extraPortal);
  }

  return portals;
}

export function buildPortalSubmissionPacket(params: {
  extraction: ExtractionResult;
  letterResult: LetterResult;
  userDetails: UserDetails;
  fullLetterText: string;
}): {
  department: string;
  subject: string;
  locationLine: string;
  coordinatesLine: string | null;
  packetText: string;
} {
  const { extraction, letterResult, fullLetterText } = params;
  const department = getDepartmentForCategory(extraction.category);
  const locationLine = formatLocationSummary(extraction.location);
  const hasCoords =
    typeof extraction.location.lat === "number" &&
    Number.isFinite(extraction.location.lat) &&
    typeof extraction.location.lng === "number" &&
    Number.isFinite(extraction.location.lng);

  const coordinatesLine = hasCoords
    ? `${extraction.location.lat!.toFixed(6)}, ${extraction.location.lng!.toFixed(6)}${
        extraction.location.plusCode
          ? ` (Plus Code: ${extraction.location.plusCode})`
          : ""
      }`
    : null;

  const packetLines = [
    `Department: ${department}`,
    `Subject: ${letterResult.subject}`,
    `Location: ${locationLine}`,
    ...(coordinatesLine ? [`Map Pin Coordinates: ${coordinatesLine}`] : []),
    "",
    fullLetterText,
  ];

  return {
    department,
    subject: letterResult.subject,
    locationLine,
    coordinatesLine,
    packetText: packetLines.join("\n"),
  };
}
